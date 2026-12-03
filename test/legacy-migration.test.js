import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createTestDatabase } from './database-fixture.js';

test('imports legacy SQLite data and refuses to overwrite a populated database', async () => {
  const database = createTestDatabase();
  const dir = mkdtempSync(join(tmpdir(), 'commonplace-legacy-'));
  const file = join(dir, 'legacy.sqlite');
  const db = new DatabaseSync(file);
  const token = createHash('sha256').update('existing-token').digest('hex');
  db.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, password TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id), expires_at INTEGER NOT NULL);
    CREATE TABLE items (id INTEGER PRIMARY KEY, owner_id INTEGER NOT NULL, title TEXT NOT NULL, category TEXT NOT NULL, description TEXT NOT NULL, condition TEXT NOT NULL, location TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE requests (id INTEGER PRIMARY KEY, item_id INTEGER NOT NULL, borrower_id INTEGER NOT NULL, start_date TEXT NOT NULL, end_date TEXT NOT NULL, message TEXT NOT NULL, status TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    INSERT INTO users(id,name,email,password) VALUES (7,'Existing member','existing@example.com','hashed');
    INSERT INTO items(id,owner_id,title,category,description,condition,location) VALUES (12,7,'Test book','Books','An existing shared book','Good','Campus');`);
  db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(token, 7, Date.now() + 60000);
  db.close();
  const runImport = () => spawnSync(process.execPath, ['scripts/import-sqlite.js', file], { env: { ...process.env, DATABASE_URL: database.url }, encoding: 'utf8' });
  try {
    const result = runImport();
    assert.equal(result.status, 0, result.stderr);
    assert.equal((await database.prisma.user.findUnique({ where: { id: 7 } })).email, 'existing@example.com');
    assert.equal((await database.prisma.session.findUnique({ where: { token } })).user_id, 7);
    assert.equal((await database.prisma.item.findUnique({ where: { id: 12 } })).available, 1);
    const next = await database.prisma.user.create({ data: { name: 'New', email: 'new@example.com', password: 'hash' } });
    assert.ok(next.id > 7);
    assert.notEqual(runImport().status, 0);
    assert.equal(await database.prisma.user.count(), 2);
  } finally {
    await database.cleanup();
    rmSync(dir, { recursive: true, force: true });
  }
});
