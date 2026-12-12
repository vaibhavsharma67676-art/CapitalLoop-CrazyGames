import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import type { ClientToServerEvents, ServerToClientEvents } from '@capitalloop/shared';
import compression from 'compression';
import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { Server } from 'socket.io';
import type { ServerConfig } from './config';
import { GameController } from './game/gameController';
import { createApiRouter } from './http/apiRoutes';
import { createErrorHandler } from './middleware/errorHandler';
import { createHttpRateLimitMiddleware } from './middleware/httpRateLimit';
import { MatchmakingManager } from './rooms/matchmakingManager';
import { RoomManager } from './rooms/roomManager';
import { roomCodeSchema } from './security/validators';
import { AuthService } from './services/authService';
import { AppDatabase } from './services/db/database';
import { createSqlAdapter } from './services/db/sqlAdapter';
import { createLogger, type Logger } from './services/logger';
import { FilePersistenceService } from './services/persistenceService';
import { StatsService } from './services/statsService';
import { registerSocketHandlers } from './sockets/registerHandlers';

export interface CapitalLoopServerInstance {
  app: Express;
  httpServer: http.Server;
  io: Server<ClientToServerEvents, ServerToClientEvents>;
  roomManager: RoomManager;
  matchmakingManager: MatchmakingManager;
  gameController: GameController;
  logger: Logger;
  db: AppDatabase;
  init: () => Promise<void>;
  close: () => Promise<void>;
}

const CRAZYGAMES_ALLOWED_DOMAINS = [
  'crazygames.com',
  'crazygames.eu',
  'crazygames.io',
  '1001juegos.com',
  'crazygames.fr',
  'crazygames.de',
  'crazygames.es',
  'crazygames.it',
  'crazygames.nl',
  'crazygames.pl',
  'crazygames.ru',
  'crazygames.co.id',
  'crazygames.jp',
  'crazygames.com.br',
  'crazygames.com.tr',
] as const;

function isCrazyGamesOrLocalOrigin(origin: string): boolean {
  try {
    const parsed = new URL(origin);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return false;
    }

    const hostname = parsed.hostname.toLowerCase();
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return true;
    }

    if (parsed.protocol !== 'https:') {
      return false;
    }

    return CRAZYGAMES_ALLOWED_DOMAINS.some(
      (domain) => hostname === domain || hostname.endsWith(`.${domain}`),
    );
  } catch {
    return false;
  }
}

function createCorsOriginValidator(configuredOrigins: string[]) {
  const allowWildcard = configuredOrigins.includes('*');
  const exactOrigins = new Set(
    configuredOrigins.map((origin) => origin.replace(/\/+$/, '').toLowerCase()),
  );

  return (
    origin: string | undefined,
    callback: (err: Error | null, allow?: boolean) => void,
  ): void => {
    // Allow non-browser health probes and direct server checks
    if (!origin) {
      callback(null, true);
      return;
    }

    const normalized = origin.replace(/\/+$/, '').toLowerCase();
    if (allowWildcard || exactOrigins.has(normalized) || isCrazyGamesOrLocalOrigin(origin)) {
      callback(null, true);
      return;
    }

    callback(null, false);
  };
}

export async function createCapitalLoopServer(
  config: ServerConfig,
): Promise<CapitalLoopServerInstance> {
  const logger = createLogger(config.logLevel, config.nodeEnv === 'test');
  const app = express();
  const isProduction = config.nodeEnv === 'production';

  if (isProduction && !process.env.JWT_SECRET) {
    logger.warn(
      'JWT_SECRET is not set — an ephemeral secret was generated. Set JWT_SECRET in the environment if persistent sessions are needed.',
    );
  }

  if (config.trustProxy > 0) {
    app.set('trust proxy', config.trustProxy);
  }

  app.disable('x-powered-by');

  const allowedOrigins = config.clientOrigin
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  const corsOriginValidator = createCorsOriginValidator(allowedOrigins);
  const crazyGamesFrameAncestors = CRAZYGAMES_ALLOWED_DOMAINS.flatMap((domain) => [
    `https://${domain}`,
    `https://*.${domain}`,
  ]);

  app.use(
    helmet({
      frameguard: false,
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'", 'https://sdk.crazygames.com'],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'https:'],
          connectSrc: [
            "'self'",
            'ws:',
            'wss:',
            ...crazyGamesFrameAncestors,
            ...allowedOrigins.filter((o) => o !== '*'),
          ],
          objectSrc: ["'none'"],
          frameAncestors: [
            "'self'",
            ...crazyGamesFrameAncestors,
            ...(isProduction ? [] : ['http://localhost:*', 'http://127.0.0.1:*']),
          ],
        },
      },
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.use(
    cors({
      origin: corsOriginValidator,
      credentials: true,
    }),
  );

  // HTTP compression (gzip/brotli) — keeps payloads light on low-tier hosting.
  app.use(compression());

  app.use(express.json({ limit: '2mb' }));

  const persistence = new FilePersistenceService(config.dataDir, config.enablePersistence, logger);
  const roomManager = new RoomManager(config, persistence, logger);
  const matchmakingManager = new MatchmakingManager(roomManager, config.matchmakingEnabled);

  // ---- Database, auth & stats ------------------------------------------------
  const avatarsDir = path.join(config.dataDir, 'avatars');
  let database: AppDatabase;
  let authService: AuthService;
  try {
    const adapter = await createSqlAdapter({
      databaseUrl: config.databaseUrl,
      sqliteFile: config.sqliteDbFile,
      logger,
    });
    database = new AppDatabase(adapter, logger);
    authService = new AuthService(database, config.jwtSecret);
  } catch (err) {
    logger.error('Failed to initialize database adapter', {
      error: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }
  const statsService = new StatsService(database, logger);

  const httpServer = http.createServer(app);
  const io = new Server<ClientToServerEvents, ServerToClientEvents>(httpServer, {
    cors: {
      origin: corsOriginValidator,
      credentials: true,
    },
    transports: ['websocket', 'polling'],
    pingInterval: 20_000,
    pingTimeout: 25_000,
    maxHttpBufferSize: 128 * 1024,
    // Per-message WebSocket compression to cut sync payload sizes.
    perMessageDeflate: {
      threshold: 1024,
    },
  });

  const gameController = new GameController(io, roomManager, logger);
  const stopSocketIntervals = registerSocketHandlers(
    io,
    roomManager,
    matchmakingManager,
    gameController,
    config,
    logger,
    {
      resolveSocketUserId: (cookieHeader) => {
        const token = authService.parseSessionCookie(cookieHeader);
        return authService.resolveUserIdFromTokenSync(token);
      },
      onMatchConcluded: (roomCode, record, gameState) => {
        statsService.recordMatchConclusion(record, gameState);
      },
    },
  );

  app.use(
    '/api',
    createHttpRateLimitMiddleware(config.rateLimitMaxHttpRequests, config.rateLimitWindowMs),
  );
  app.use(
    '/api',
    createApiRouter({
      auth: authService,
      db: database,
      logger,
      avatarsDir,
      isProduction,
    }),
  );

  // Health probe for Railway / reverse proxy / Docker
  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'capitalloop-crazygames-server',
      mode: config.matchmakingEnabled ? 'private-rooms-and-quick-match' : 'private-rooms-only',
      features: {
        privateRooms: true,
        bots: true,
        quickMatch: config.matchmakingEnabled,
        quickChatOnly: true,
        boards: 3,
      },
      timestamp: Date.now(),
    });
  });

  // Prevent search crawlers from indexing the dedicated CrazyGames backend host
  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain').send('User-agent: *\nDisallow: /\n');
  });

  // Safe public client configuration (never leaks secrets or private rooms)
  app.get('/api/public-config', (_req, res) => {
    res.json({
      ok: true,
      matchmakingEnabled: config.matchmakingEnabled,
      serverNow: Date.now(),
    });
  });

  // Strict single-code invite check (NO public room listing or player disclosure)
  app.get('/api/rooms/:roomCode/validate', (req, res) => {
    const parsed = roomCodeSchema.safeParse(req.params.roomCode);
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        exists: false,
        joinable: false,
        reason: 'Invalid 5-character private room code.',
      });
      return;
    }

    const status = roomManager.validateInviteCode(parsed.data);
    res.json({ ok: true, ...status });
  });

  // Explicit 404 for any other /api route
  app.use('/api', (_req, res) => {
    res.status(404).json({ ok: false, code: 'NOT_FOUND', error: 'Endpoint not found.' });
  });

  // Serve compiled Vite SPA when present
  if (fs.existsSync(config.clientDistPath)) {
    const indexHtml = fs.readFileSync(path.join(config.clientDistPath, 'index.html'), 'utf8');

    // Deep links (/join/:code, /faq, ...) resolve Vite's relative "./assets/..."
    // paths against the route directory (e.g. /join/assets/...) and 404. Injecting
    // <base href="/"> makes every deep link resolve assets from the site root while
    // keeping the Vite `base: './'` build required for CrazyGames ZIP hosting.
    const indexHtmlWithBase = indexHtml.includes('<base href=')
      ? indexHtml
      : indexHtml.replace('<head>', '<head>\n    <base href="/">');

    app.use(
      '/assets',
      express.static(path.join(config.clientDistPath, 'assets'), {
        fallthrough: false,
        maxAge: '1y',
        immutable: true,
      }),
    );
    app.use(
      express.static(config.clientDistPath, {
        maxAge: '1h',
        index: false,
      }),
    );

    app.get('*', (_req, res) => {
      res.type('html').send(indexHtmlWithBase);
    });
  }

  app.use(createErrorHandler(logger, isProduction));

  return {
    app,
    httpServer,
    io,
    roomManager,
    matchmakingManager,
    gameController,
    logger,
    db: database,
    init: async () => {
      await database.init();
      await roomManager.init();
    },
    close: async () => {
      matchmakingManager.clearAll();
      stopSocketIntervals();
      gameController.shutdown();
      await roomManager.shutdown();
      await database.close();
      await new Promise<void>((resolve) => {
        io.close(() => {
          if (httpServer.listening) {
            httpServer.close(() => resolve());
          } else {
            resolve();
          }
        });
      });
    },
  };
}
