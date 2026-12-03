import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

test('upgrades a legacy database without losing users or sessions', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'commonplace-legacy-'));
  const db = new DatabaseSync(join(dir, 'commonplace.sqlite'));
  const token = 'existing-session-token';
  db.exec(`CREATE TABLE users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, password TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
    CREATE TABLE sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
    INSERT INTO users (id, name, email, password) VALUES (1, 'Existing member', 'existing@example.com', 'unused');`);
  db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(createHash('sha256').update(token).digest('hex'), 1, Date.now() + 60000);
  db.close();
  const port = 28000 + Math.floor(Math.random() * 10000);
  const server = spawn(process.execPath, ['backend/server.js'], { env: { ...process.env, PORT: String(port), DATA_DIR: dir }, stdio: ['ignore', 'pipe', 'inherit'] });
  try {
    await new Promise((resolve, reject) => { server.stdout.once('data', resolve); server.once('error', reject); server.once('exit', code => reject(Error(`Server exited ${code}`))); });
    const response = await fetch(`http://localhost:${port}/api/me`, { headers: { Cookie: `session=${token}` } });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).user.email, 'existing@example.com');
  } finally {
    server.kill();
    await new Promise(resolve => server.once('exit', resolve));
    rmSync(dir, { recursive: true, force: true });
  }
});
