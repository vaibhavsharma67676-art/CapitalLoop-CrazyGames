import { createSqlAdapter } from '../server/src/services/db/sqlAdapter';
import { AppDatabase } from '../server/src/services/db/database';
import { createLogger } from '../server/src/services/logger';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const dir = mkdtempSync(path.join(tmpdir(), 'cl-repro-'));
const logger = createLogger('error', true);
const adapter = await createSqlAdapter({ databaseUrl: '', sqliteFile: path.join(dir, 'test.db'), logger });
const db = new AppDatabase(adapter, logger);
await db.init();
const created = await db.createUser({ username: 'AdapterUser', emailDisplay: 'a@example.com', passwordSalt: 's', passwordHash: 'h' });
console.log('created id ok:', Boolean(created.id));
const c1 = await db.countUsers();
const totalRow = await adapter.get('SELECT COUNT(*) AS total FROM users');
console.log('countUsers =', c1, '| raw total =', totalRow);
await db.close();
rmSync(dir, { recursive: true, force: true });
