// What does leaderboard "seed" show on a fresh DB?
import { createSqlAdapter } from '../server/src/services/db/sqlAdapter';
import { AppDatabase } from '../server/src/services/db/database';
import { createLogger } from '../server/src/services/logger';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
const dir = mkdtempSync(path.join(tmpdir(), 'cl-f-'));
const logger = createLogger('error', true);
const adapter = await createSqlAdapter({ databaseUrl: '', sqliteFile: path.join(dir, 'test.db'), logger });
const db = new AppDatabase(adapter, logger);
await db.init();
const board = await db.getLeaderboard('wins', 10);
console.log('fresh leaderboard rows =', board.length, board.map(r => r.username).join(','));
console.log('countUsers on fresh =', await db.countUsers());
await db.close();
rmSync(dir, { recursive: true, force: true });
