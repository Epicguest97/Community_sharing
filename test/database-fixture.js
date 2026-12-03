import { randomBytes } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { PrismaClient } from '@prisma/client';

// Each test file receives its own schema; never point TEST_DATABASE_URL at production.
export function createTestDatabase() {
  if (!process.env.TEST_DATABASE_URL) throw new Error('TEST_DATABASE_URL is required and must point to a disposable PostgreSQL database.');
  const schema = `test_${randomBytes(8).toString('hex')}`;
  const url = new URL(process.env.TEST_DATABASE_URL);
  if (!['localhost', '127.0.0.1', '::1', '[::1]'].includes(url.hostname)) throw new Error('Tests require a local PostgreSQL database.');
  url.searchParams.set('schema', schema);
  const connection = url.toString();
  const migration = spawnSync(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], { env: { ...process.env, DATABASE_URL: connection }, encoding: 'utf8' });
  if (migration.status !== 0) throw new Error(`Test database migration failed: ${migration.stderr}`);
  const prisma = new PrismaClient({ datasources: { db: { url: connection } } });
  return { url: connection, prisma, async cleanup() { await prisma.$executeRawUnsafe(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`); await prisma.$disconnect(); } };
}
