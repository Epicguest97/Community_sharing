import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createTestDatabase } from './database-fixture.js';

test('seed creates a usable owner and samples once without changing existing accounts', async () => {
  const database = createTestDatabase();
  const env = { ...process.env, DATABASE_URL: database.url, SEED_OWNER_EMAIL: 'seed@example.com', SEED_OWNER_NAME: 'Example Owner', SEED_OWNER_PASSWORD: 'test-password-123' };
  const run = variables => spawnSync(process.execPath, ['scripts/seed.js'], { env: { ...env, ...variables }, encoding: 'utf8' });
  try {
    let result = run({});
    assert.equal(result.status, 0, result.stderr);
    assert.equal(await database.prisma.user.count(), 1);
    assert.equal(await database.prisma.item.count(), 4);
    result = run({});
    assert.equal(result.status, 0, result.stderr);
    assert.equal(await database.prisma.item.count(), 4);
    result = run({ SEED_OWNER_PASSWORD: 'wrong-password' });
    assert.notEqual(result.status, 0);
    assert.equal(await database.prisma.item.count(), 4);
  } finally { await database.cleanup(); }
});
