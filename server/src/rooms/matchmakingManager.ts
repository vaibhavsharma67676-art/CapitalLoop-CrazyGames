import {
  MIN_PLAYERS,
  type BotDifficulty,
  type GameSpeed,
  type MapId,
  type MatchmakingPreferences,
  type MatchmakingStatusPayload,
  type RoomSessionCredentials,
} from '@capitalloop/shared';
import type { RoomManager } from './roomManager';

export interface QueueEntry {
  socketId: string;
  clientIp: string;
  nickname: string;
  mapId: MapId;
  gameSpeed: GameSpeed;
  targetPlayers: number;
  preferredColor?: string;
  preferredTokenEmoji?: string;
  userId?: string | null;
  joinedAt: number;
  bucketKey: string;
}

export interface MatchFormedResult {
  roomCode: string;
  hostPlayerId: string;
  hostSessionToken: string;
  assignments: Array<{ socketId: string; credentials: RoomSessionCredentials }>;
}

export type EnqueueOutcome =
  | {
      ok: true;
      matched: false;
      status: MatchmakingStatusPayload;
      bucketSocketIds: string[];
    }
  | {
      ok: true;
      matched: true;
      match: MatchFormedResult;
    }
  | {
      ok: false;
      code: string;
      error: string;
    };

/**
 * Isolated public Quick Match queue with CrazyGames Smart Auto-Bot Fill.
 * - Matches real players strictly by compatible (mapId, gameSpeed, targetPlayers).
 * - If seats remain open after `botFillDelayMs` (default 12s), auto-fills open seats with smart AI bots
 *   so online players and QA reviewers never get stuck searching in an empty queue.
 * - Never exposes or interacts with PRIVATE rooms.
 */
export class MatchmakingManager {
  private readonly entriesBySocket = new Map<string, QueueEntry>();
  private readonly buckets = new Map<string, string[]>();
  private readonly bucketTimers = new Map<string, NodeJS.Timeout>();
  private botFillDelayMs: number;
  private botFillDifficulty: BotDifficulty = 'MEDIUM';
  private onAutoMatched: ((match: MatchFormedResult) => void) | null = null;

  constructor(
    private readonly roomManager: RoomManager,
    private readonly enabled: boolean,
    botFillDelayMs = 12_000,
  ) {
    this.botFillDelayMs = Math.max(0, Math.floor(botFillDelayMs));
  }

  setBotFillDelayMs(delayMs: number): void {
    this.botFillDelayMs = Math.max(0, Math.floor(delayMs));
  }

  setOnAutoMatched(handler: ((match: MatchFormedResult) => void) | null): void {
    this.onAutoMatched = handler;
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  getQueueCount(): number {
    return this.entriesBySocket.size;
  }

  enqueue(input: {
    socketId: string;
    clientIp: string;
    prefs: MatchmakingPreferences;
    userId?: string | null;
  }): EnqueueOutcome {
    if (!this.enabled) {
      return {
        ok: false,
        code: 'FEATURE_DISABLED',
        error: 'Public Quick Matchmaking is currently disabled on this server.',
      };
    }

    if (this.roomManager.isSocketInRoom(input.socketId)) {
      return {
        ok: false,
        code: 'ALREADY_IN_ROOM',
        error: 'Leave your current room before searching for a Quick Match.',
      };
    }

    if (this.entriesBySocket.has(input.socketId)) {
      return {
        ok: false,
        code: 'ALREADY_QUEUED',
        error: 'You are already searching for a Quick Match.',
      };
    }

    const targetPlayers = Math.max(MIN_PLAYERS, Math.min(4, Math.floor(input.prefs.targetPlayers)));
    const bucketKey = `${input.prefs.mapId}:${input.prefs.gameSpeed}:${targetPlayers}`;
    const entry: QueueEntry = {
      socketId: input.socketId,
      clientIp: input.clientIp,
      nickname: input.prefs.nickname.trim(),
      mapId: input.prefs.mapId,
      gameSpeed: input.prefs.gameSpeed,
      targetPlayers,
      preferredColor: input.prefs.preferredColor,
      preferredTokenEmoji: input.prefs.preferredTokenEmoji,
      userId: input.userId ?? null,
      joinedAt: Date.now(),
      bucketKey,
    };

    this.entriesBySocket.set(input.socketId, entry);
    const bucket = this.buckets.get(bucketKey) ?? [];
    bucket.push(input.socketId);
    this.buckets.set(bucketKey, bucket);

    if (bucket.length >= targetPlayers) {
      this.clearBucketTimer(bucketKey);

      const matchedIds = bucket.splice(0, targetPlayers);
      if (bucket.length === 0) {
        this.buckets.delete(bucketKey);
      } else {
        this.scheduleBucketBotFill(bucketKey);
      }

      const matchedEntries: QueueEntry[] = [];
      for (const sid of matchedIds) {
        const found = this.entriesBySocket.get(sid);
        this.entriesBySocket.delete(sid);
        if (found) matchedEntries.push(found);
      }

      const created = this.roomManager.createPublicMatchRoom({
        mapId: entry.mapId,
        gameSpeed: entry.gameSpeed,
        seats: matchedEntries.map((m) => ({
          nickname: m.nickname,
          clientIp: m.clientIp,
          socketId: m.socketId,
          preferredColor: m.preferredColor,
          preferredTokenEmoji: m.preferredTokenEmoji,
          userId: m.userId,
        })),
      });

      if (!created.ok) {
        return created;
      }

      const hostAssignment = created.data.assignments[0]!;
      return {
        ok: true,
        matched: true,
        match: {
          roomCode: created.data.roomCode,
          hostPlayerId: hostAssignment.credentials.playerId,
          hostSessionToken: hostAssignment.credentials.sessionToken,
          assignments: created.data.assignments,
        },
      };
    }

    this.scheduleBucketBotFill(bucketKey);

    return {
      ok: true,
      matched: false,
      status: this.buildStatusForEntry(entry, bucket.length),
      bucketSocketIds: [...bucket],
    };
  }

  cancel(socketId: string): {
    removed: boolean;
    affectedSocketIds: string[];
    updatedStatus?: MatchmakingStatusPayload;
  } {
    const entry = this.entriesBySocket.get(socketId);
    if (!entry) {
      return { removed: false, affectedSocketIds: [] };
    }

    this.entriesBySocket.delete(socketId);
    const bucket = this.buckets.get(entry.bucketKey);
    if (!bucket) {
      this.clearBucketTimer(entry.bucketKey);
      return { removed: true, affectedSocketIds: [] };
    }

    const filtered = bucket.filter((id) => id !== socketId);
    if (filtered.length === 0) {
      this.buckets.delete(entry.bucketKey);
      this.clearBucketTimer(entry.bucketKey);
      return { removed: true, affectedSocketIds: [] };
    }

    this.buckets.set(entry.bucketKey, filtered);
    const firstRemaining = this.entriesBySocket.get(filtered[0]!);
    return {
      removed: true,
      affectedSocketIds: [...filtered],
      updatedStatus: firstRemaining
        ? this.buildStatusForEntry(firstRemaining, filtered.length)
        : undefined,
    };
  }

  getStatusForSocket(socketId: string): MatchmakingStatusPayload | null {
    const entry = this.entriesBySocket.get(socketId);
    if (!entry) return null;
    const bucket = this.buckets.get(entry.bucketKey) ?? [];
    return this.buildStatusForEntry(entry, bucket.length);
  }

  clearAll(): void {
    for (const timer of this.bucketTimers.values()) {
      clearTimeout(timer);
    }
    this.bucketTimers.clear();
    this.entriesBySocket.clear();
    this.buckets.clear();
  }

  private scheduleBucketBotFill(bucketKey: string): void {
    if (this.botFillDelayMs <= 0 || this.bucketTimers.has(bucketKey)) {
      return;
    }

    const timer = setTimeout(() => {
      this.bucketTimers.delete(bucketKey);
      this.fillBucketWithBots(bucketKey);
    }, this.botFillDelayMs);
    timer.unref();
    this.bucketTimers.set(bucketKey, timer);
  }

  private clearBucketTimer(bucketKey: string): void {
    const timer = this.bucketTimers.get(bucketKey);
    if (timer) {
      clearTimeout(timer);
      this.bucketTimers.delete(bucketKey);
    }
  }

  private fillBucketWithBots(bucketKey: string): void {
    const bucket = this.buckets.get(bucketKey);
    if (!bucket || bucket.length === 0) return;

    const firstEntry = this.entriesBySocket.get(bucket[0]!);
    if (!firstEntry) {
      this.buckets.delete(bucketKey);
      return;
    }

    const takeCount = Math.min(bucket.length, firstEntry.targetPlayers);
    const matchedIds = bucket.splice(0, takeCount);
    if (bucket.length === 0) {
      this.buckets.delete(bucketKey);
    } else {
      this.scheduleBucketBotFill(bucketKey);
    }

    const matchedEntries: QueueEntry[] = [];
    for (const sid of matchedIds) {
      const found = this.entriesBySocket.get(sid);
      this.entriesBySocket.delete(sid);
      if (found) matchedEntries.push(found);
    }

    if (matchedEntries.length === 0) return;

    const botsNeeded = Math.max(
      firstEntry.targetPlayers - matchedEntries.length,
      MIN_PLAYERS - matchedEntries.length,
      0,
    );

    const created = this.roomManager.createPublicMatchRoom({
      mapId: firstEntry.mapId,
      gameSpeed: firstEntry.gameSpeed,
      botCount: botsNeeded,
      botDifficulty: this.botFillDifficulty,
      seats: matchedEntries.map((m) => ({
        nickname: m.nickname,
        clientIp: m.clientIp,
        socketId: m.socketId,
        preferredColor: m.preferredColor,
        preferredTokenEmoji: m.preferredTokenEmoji,
        userId: m.userId,
      })),
    });

    if (!created.ok) return;

    const hostAssignment = created.data.assignments[0];
    if (!hostAssignment) return;

    this.onAutoMatched?.({
      roomCode: created.data.roomCode,
      hostPlayerId: hostAssignment.credentials.playerId,
      hostSessionToken: hostAssignment.credentials.sessionToken,
      assignments: created.data.assignments,
    });
  }

  private buildStatusForEntry(entry: QueueEntry, queueSize: number): MatchmakingStatusPayload {
    return {
      status: 'SEARCHING',
      queueSize,
      targetPlayers: entry.targetPlayers,
      waitedSeconds: Math.max(0, Math.floor((Date.now() - entry.joinedAt) / 1000)),
      mapId: entry.mapId,
      gameSpeed: entry.gameSpeed,
    };
  }
}
