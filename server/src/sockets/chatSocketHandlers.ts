import type { ClientToServerEvents, ServerToClientEvents } from '@capitalloop/shared';
import type { Server, Socket } from 'socket.io';
import type { RoomManager } from '../rooms/roomManager';
import { moderateChatMessage } from '../security/chatModeration';
import type { SlidingWindowRateLimiter } from '../security/rateLimiter';
import { chatSendSchema } from '../security/validators';

const DUPLICATE_SPAM_WINDOW_MS = 3_000;

export function registerChatSocketHandlers(
  io: Server<ClientToServerEvents, ServerToClientEvents>,
  socket: Socket<ClientToServerEvents, ServerToClientEvents>,
  roomManager: RoomManager,
  chatRateLimiter: SlidingWindowRateLimiter,
): void {
  let lastTextNorm = '';
  let lastSentAt = 0;

  socket.on('chat:send', (rawPayload, ack) => {
    if (typeof ack !== 'function') return;

    if (!chatRateLimiter.consume(`chat:${socket.id}`).allowed) {
      ack({ ok: false, code: 'RATE_LIMITED', error: 'You are sending messages too quickly.' });
      return;
    }

    const parsed = chatSendSchema.safeParse(rawPayload);
    if (!parsed.success) {
      ack({
        ok: false,
        code: 'VALIDATION_ERROR',
        error: parsed.error.issues[0]?.message ?? 'Invalid chat message.',
      });
      return;
    }

    const moderated = moderateChatMessage(parsed.data.text);
    if (!moderated.ok) {
      ack(moderated);
      return;
    }

    // Lightweight duplicate-message anti-spam protection (zero memory overhead)
    const now = Date.now();
    const norm = moderated.text.toLowerCase();
    if (norm === lastTextNorm && now - lastSentAt < DUPLICATE_SPAM_WINDOW_MS) {
      ack({
        ok: false,
        code: 'RATE_LIMITED',
        error: 'Please wait a moment before repeating the same message.',
      });
      return;
    }
    lastTextNorm = norm;
    lastSentAt = now;

    const result = roomManager.addChatMessage(
      parsed.data.roomCode,
      parsed.data.playerId,
      parsed.data.sessionToken,
      moderated.text,
      parsed.data.channel ?? 'ALL',
    );

    if (!result.ok) {
      ack(result);
      return;
    }

    // Team-only private chat: deliver exclusively to teammate sockets
    if (result.data.channel === 'TEAM' && result.data.teamId) {
      const targetSocketIds = new Set(
        roomManager.getTeamSocketIds(parsed.data.roomCode, result.data.teamId),
      );
      targetSocketIds.add(socket.id);
      for (const sid of targetSocketIds) {
        io.sockets.sockets.get(sid)?.emit('chat:message', result.data);
      }
    } else {
      io.to(parsed.data.roomCode).emit('chat:message', result.data);
    }

    ack({ ok: true, data: { messageId: result.data.id } });
  });
}
