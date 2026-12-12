import type { ClientToServerEvents, GameState, ServerToClientEvents } from '@capitalloop/shared';
import type { Server } from 'socket.io';
import type { ServerConfig } from '../config';
import type { GameController } from '../game/gameController';
import type { MatchmakingManager } from '../rooms/matchmakingManager';
import type { RoomManager } from '../rooms/roomManager';
import type { ServerRoomRecord } from '../rooms/roomTypes';
import { SlidingWindowRateLimiter } from '../security/rateLimiter';
import type { Logger } from '../services/logger';
import { registerChatSocketHandlers } from './chatSocketHandlers';
import { registerGameSocketHandlers } from './gameSocketHandlers';
import {
  dispatchFormedQuickMatch,
  registerMatchmakingSocketHandlers,
} from './matchmakingSocketHandlers';
import { registerRoomSocketHandlers } from './roomSocketHandlers';

export function registerSocketHandlers(
  io: Server<ClientToServerEvents, ServerToClientEvents>,
  roomManager: RoomManager,
  matchmakingManager: MatchmakingManager,
  gameController: GameController,
  config: ServerConfig,
  logger: Logger,
  deps: {
    /** Fast signature-only account binding for sockets (from the session cookie). */
    resolveSocketUserId?: (cookieHeader: string | undefined) => string | null;
    /** Server-authoritative stats/XP recording when a match concludes. */
    onMatchConcluded?: (roomCode: string, record: ServerRoomRecord, gameState: GameState) => void;
  } = {},
): () => void {
  const joinRateLimiter = new SlidingWindowRateLimiter(30, 60_000);
  const eventRateLimiter = new SlidingWindowRateLimiter(
    config.socketMaxEventsPerWindow,
    config.socketWindowMs,
  );
  const chatRateLimiter = new SlidingWindowRateLimiter(12, 10_000);

  const pruneInterval = setInterval(() => {
    joinRateLimiter.prune();
    eventRateLimiter.prune();
    chatRateLimiter.prune();
  }, 60_000);
  pruneInterval.unref();

  roomManager.setHooks({
    onRoomUpdated: (roomCode, snapshot) => {
      io.to(roomCode).emit('room:state', snapshot);
    },
    onMatchConcluded: deps.onMatchConcluded,
  });

  // Enable CrazyGames 12-second smart auto-bot fill for online matchmaking
  matchmakingManager.setBotFillDelayMs(config.matchmakingBotFillDelayMs);
  matchmakingManager.setOnAutoMatched((match) => {
    const ok = dispatchFormedQuickMatch(io, roomManager, match, gameController);
    if (ok) {
      logger.info('Auto-filled online Quick Match with smart AI bots', {
        roomCode: match.roomCode,
        humans: match.assignments.length,
      });
    }
  });

  io.on('connection', (socket) => {
    logger.debug('Socket connected', { socketId: socket.id });

    const cookieHeader = socket.handshake.headers.cookie;
    socket.data.userId = deps.resolveSocketUserId
      ? deps.resolveSocketUserId(typeof cookieHeader === 'string' ? cookieHeader : undefined)
      : null;

    registerRoomSocketHandlers(
      io,
      socket,
      roomManager,
      gameController,
      joinRateLimiter,
      eventRateLimiter,
      config.trustProxy,
      matchmakingManager,
    );
    registerMatchmakingSocketHandlers(
      io,
      socket,
      roomManager,
      matchmakingManager,
      gameController,
      joinRateLimiter,
      config.trustProxy,
    );
    registerGameSocketHandlers(socket, gameController, eventRateLimiter);
    registerChatSocketHandlers(io, socket, roomManager, chatRateLimiter);

    socket.on('disconnect', (reason) => {
      logger.debug('Socket disconnected', { socketId: socket.id, reason });

      const cancelled = matchmakingManager.cancel(socket.id);
      if (cancelled.updatedStatus) {
        for (const sid of cancelled.affectedSocketIds) {
          io.sockets.sockets.get(sid)?.emit('matchmaking:status', cancelled.updatedStatus);
        }
      }

      const result = roomManager.handleSocketDisconnect(socket.id);
      if (result) {
        if (result.roomDeleted) {
          gameController.clearQuickMatchSetupTimeout(result.roomCode);
        } else if (result.snapshot) {
          io.to(result.roomCode).emit('room:state', result.snapshot);
        }
      }
    });
  });

  return () => {
    clearInterval(pruneInterval);
    matchmakingManager.setOnAutoMatched(null);
    matchmakingManager.clearAll();
  };
}
