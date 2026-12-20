import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import type { ClientToServerEvents, ServerToClientEvents } from '@capitalloop/shared';
import compression from 'compression';
import cors, { type CorsOptions } from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import { Server } from 'socket.io';
import { isAllowedOrigin, type ServerConfig } from './config';
import { GameController } from './game/gameController';
import { createApiRouter } from './http/apiRoutes';
import { createErrorHandler } from './middleware/errorHandler';
import { createHttpRateLimitMiddleware } from './middleware/httpRateLimit';
import { MatchmakingManager } from './rooms/matchmakingManager';
import { RoomManager } from './rooms/roomManager';
import { roomCodeSchema } from './security/validators';
import { renderSpaHtml } from './seo/spaSeo';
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

  const corsOriginHandler: CorsOptions['origin'] = (origin, callback) => {
    if (isAllowedOrigin(origin, config)) {
      callback(null, true);
      return;
    }
    logger.warn('Blocked CORS origin', { origin: origin ?? 'unknown' });
    callback(null, false);
  };

  app.use(
    helmet({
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
            'https:',
            ...config.allowedOrigins.filter((o) => o !== '*'),
          ],
          objectSrc: ["'none'"],
          frameAncestors: [
            "'self'",
            'https://*.crazygames.com',
            'https://*.crazygames.eu',
            'https://*.crazygames.io',
            'https://*.1001juegos.com',
            'https://*.crazygames-gameframe.com',
          ],
        },
      },
      crossOriginEmbedderPolicy: false,
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  app.use(
    cors({
      origin: corsOriginHandler,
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
      origin: corsOriginHandler,
      credentials: true,
    },
    transports: ['websocket', 'polling'],
    pingInterval: 20_000,
    pingTimeout: 25_000,
    maxHttpBufferSize: 128 * 1024,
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
      onMatchConcluded: (_roomCode, record, gameState) => {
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
      features: {
        privateRooms: true,
        bots: true,
        quickMatch: config.matchmakingEnabled,
        boards: 3,
      },
      timestamp: Date.now(),
    });
  });

  // Prevent search crawlers from indexing the dedicated CrazyGames API backend
  app.get('/robots.txt', (_req, res) => {
    res.type('text/plain');
    res.send('User-agent: *\nDisallow: /\n');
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
        reason: 'Invalid 5-character room code.',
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

    app.get('*', (req, res) => {
      const rendered = renderSpaHtml(indexHtml, req.path);
      res.type('html').send(rendered ?? indexHtml);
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
