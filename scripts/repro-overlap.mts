// Direct check of the SQL overlap query against node:sqlite
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
const sqliteModule = process.getBuiltinModule('node:sqlite') as any;
const dir = mkdtempSync(path.join(tmpdir(), 'cl-ov-'));
const db = new sqliteModule.DatabaseSync(path.join(dir, 't.db'));
db.exec('CREATE TABLE users (username_lower TEXT)');
db.prepare('INSERT INTO users (username_lower) VALUES (?)').run('adapteruser');
const names = ['cl-top-aarav','cl-top-rohan','cl-top-priya','cl-top-kabir','cl-top-sneha'];
const placeholders = names.map(() => '?').join(', ');
const row = db.prepare(`SELECT COUNT(*) AS overlap FROM users WHERE username_lower IN (${placeholders})`).get(...names);
console.log('overlap row =', row);
db.close();
rmSync(dir, { recursive: true, force: true });
