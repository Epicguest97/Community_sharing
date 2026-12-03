import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { PrismaClient } from '@prisma/client';

// Run only while the old application is stopped, against a verified SQLite backup.
const source = process.argv[2];
if (!source || !existsSync(resolve(source))) {
  console.error('Usage: node scripts/import-sqlite.js /absolute/path/to/backup.sqlite');
  process.exit(1);
}
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL must point to an already migrated, empty PostgreSQL database.');
  process.exit(1);
}
const sqlite = new DatabaseSync(resolve(source), { readOnly: true });
const prisma = new PrismaClient();
try {
  // Use a single SQLite read transaction for a consistent snapshot, including WAL data.
  sqlite.exec('BEGIN');
  const columns = sqlite.prepare('PRAGMA table_info(items)').all().map(c => c.name);
  const users = sqlite.prepare('SELECT id, name, email, password, created_at FROM users ORDER BY id').all();
  const sessions = sqlite.prepare('SELECT token, user_id, expires_at FROM sessions').all();
  const items = sqlite.prepare(`SELECT id, owner_id, title, category, description, condition, location, created_at, ${columns.includes('image_url') ? 'image_url' : "'' AS image_url"}, ${columns.includes('available') ? 'available' : '1 AS available'} FROM items ORDER BY id`).all();
  const requests = sqlite.prepare('SELECT id, item_id, borrower_id, start_date, end_date, message, status, created_at FROM requests ORDER BY id').all();
  await prisma.$transaction(async tx => {
    // Refuse to merge or overwrite a populated target. An exclusive table lock also blocks concurrent writers.
    await tx.$executeRawUnsafe('LOCK TABLE "users", "sessions", "items", "requests" IN ACCESS EXCLUSIVE MODE');
    const counts = await Promise.all([tx.user.count(), tx.session.count(), tx.item.count(), tx.request.count()]);
    if (counts.some(Boolean)) throw new Error('Target database is not empty; refusing to import.');
    for (const row of users) await tx.user.create({ data: { ...row, created_at: row.created_at ?? '' } });
    for (const row of items) await tx.item.create({ data: { ...row, created_at: row.created_at ?? '' } });
    for (const row of requests) await tx.request.create({ data: { ...row, message: row.message ?? '', created_at: row.created_at ?? '' } });
    for (const row of sessions) await tx.session.create({ data: { ...row, expires_at: BigInt(row.expires_at) } });
    for (const table of ['users', 'items', 'requests']) {
      // Table names come from this fixed list, never from user input.
      await tx.$executeRawUnsafe(`SELECT setval(pg_get_serial_sequence('"${table}"', 'id'), COALESCE((SELECT MAX(id) FROM "${table}"), 1), EXISTS (SELECT 1 FROM "${table}"))`);
    }
  }, { timeout: 120000 });
  console.log(`Imported ${users.length} users, ${items.length} items, ${requests.length} requests, and ${sessions.length} sessions.`);
} catch (error) {
  console.error('Import failed; PostgreSQL data changes were rolled back:', error.message);
  process.exitCode = 1;
} finally {
  sqlite.exec('ROLLBACK');
  sqlite.close();
  await prisma.$disconnect();
}
