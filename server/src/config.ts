import path from 'node:path';
import { randomBytes } from 'node:crypto';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });
dotenv.config({ path: path.resolve(process.cwd(), '../.env') });

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface ServerConfig {
  nodeEnv: 'development' | 'production' | 'test';
  host: string;
  port: number;
  clientOrigin: string;
  allowedOrigins: string[];
  trustProxy: number;
  dataDir: string;
  enablePersistence: boolean;
  rateLimitWindowMs: number;
  rateLimitMaxHttpRequests: number;
  socketMaxEventsPerWindow: number;
  socketWindowMs: number;
  lobbyDisconnectTtlMs: number;
  hostMigrationTtlMs: number;
  idleLobbyTtlMs: number;
  idleGameTtlMs: number;
  finishedRoomTtlMs: number;
  matchmakingEnabled: boolean;
  matchmakingBotFillDelayMs: number;
  logLevel: LogLevel;
  clientDistPath: string;
  /** Optional PostgreSQL URL (Railway). Falls back to built-in SQLite when unset. */
  databaseUrl: string | undefined;
  /** Secret used to sign auth session JWTs. Required in production. */
  jwtSecret: string;
  /** SQLite database file path (used when DATABASE_URL is not a Postgres URL). */
  sqliteDbFile: string;
}

const CRAZYGAMES_HOST_PATTERN =
  /(^|\.)(crazygames\.(com|eu|io|nl|fr|de|it|es|pt|pl|id|ru|tr|vn|za|kr|games|com\.br|co\.jp)|1001juegos\.com|crazygames-gameframe\.com)$/i;

function parseIntEnv(key: string, fallback: number): number {
  const raw = process.env[key];
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function parseBoolEnv(key: string, fallback: boolean): boolean {
  const raw = process.env[key]?.trim().toLowerCase();
  if (!raw) return fallback;
  if (raw === 'true' || raw === '1' || raw === 'yes') return true;
  if (raw === 'false' || raw === '0' || raw === 'no') return false;
  return fallback;
}

function parseLogLevel(raw: string | undefined): LogLevel {
  if (raw === 'debug' || raw === 'info' || raw === 'warn' || raw === 'error') {
    return raw;
  }
  return 'info';
}

function parseAllowedOrigins(raw: string): string[] {
  return raw
    .split(',')
    .map((entry) => entry.trim().replace(/\/+$/, ''))
    .filter((entry) => entry.length > 0);
}

function generateEphemeralSecret(): string {
  return randomBytes(48).toString('hex');
}

export function isAllowedOrigin(origin: string | undefined, config: ServerConfig): boolean {
  // Allow non-browser health checks & same-origin requests with no Origin header
  if (!origin) return true;

  const normalized = origin.trim().replace(/\/+$/, '');
  if (config.allowedOrigins.includes('*') || config.allowedOrigins.includes(normalized)) {
    return true;
  }

  try {
    const parsed = new URL(normalized);
    if (CRAZYGAMES_HOST_PATTERN.test(parsed.hostname)) {
      return true;
    }
    if (
      config.nodeEnv !== 'production' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1')
    ) {
      return true;
    }
  } catch {
    return false;
  }

  return false;
}

export function loadServerConfig(overrides: Partial<ServerConfig> = {}): ServerConfig {
  const envRaw = process.env.NODE_ENV;
  const nodeEnv: ServerConfig['nodeEnv'] =
    envRaw === 'production' || envRaw === 'test' ? envRaw : 'development';

  const clientOrigin = process.env.CLIENT_ORIGIN ?? 'http://localhost:5173';
  const allowedOrigins = parseAllowedOrigins(clientOrigin);

  const base: ServerConfig = {
    nodeEnv,
    host: process.env.HOST ?? '0.0.0.0',
    port: parseIntEnv('PORT', 4000),
    clientOrigin,
    allowedOrigins,
    trustProxy: parseIntEnv('TRUST_PROXY', 0),
    dataDir: path.resolve(process.cwd(), process.env.DATA_DIR ?? './data'),
    enablePersistence: nodeEnv !== 'test',
    rateLimitWindowMs: parseIntEnv('RATE_LIMIT_WINDOW_MS', 60_000),
    rateLimitMaxHttpRequests: parseIntEnv('RATE_LIMIT_MAX_HTTP_REQUESTS', 150),
    socketMaxEventsPerWindow: parseIntEnv('SOCKET_MAX_EVENTS_PER_WINDOW', 90),
    socketWindowMs: parseIntEnv('SOCKET_WINDOW_MS', 10_000),
    lobbyDisconnectTtlMs: parseIntEnv('LOBBY_DISCONNECT_TTL_MS', 120_000),
    hostMigrationTtlMs: parseIntEnv('HOST_MIGRATION_TTL_MS', 90_000),
    idleLobbyTtlMs: parseIntEnv('IDLE_LOBBY_TTL_MS', 7_200_000),
    idleGameTtlMs: parseIntEnv('IDLE_GAME_TTL_MS', 43_200_000),
    finishedRoomTtlMs: parseIntEnv('FINISHED_ROOM_TTL_MS', 1_800_000),
    matchmakingEnabled: parseBoolEnv('MATCHMAKING_ENABLED', true),
    matchmakingBotFillDelayMs: parseIntEnv('MATCHMAKING_BOT_FILL_DELAY_MS', 10_000),
    logLevel: parseLogLevel(process.env.LOG_LEVEL),
    clientDistPath: path.resolve(__dirname, '../../client/dist'),
    databaseUrl: process.env.DATABASE_URL,
    jwtSecret: process.env.JWT_SECRET?.trim() || generateEphemeralSecret(),
    sqliteDbFile: path.resolve(process.cwd(), process.env.SQLITE_DB_FILE ?? './data/capitalloop.db'),
  };

  return { ...base, ...overrides };
}
