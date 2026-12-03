import { PrismaClient } from "@prisma/client";
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";

const dataDir = resolve(process.env.DATA_DIR || "./data");
mkdirSync(dataDir, { recursive: true });
export const prisma = new PrismaClient({
  datasources: { db: { url: `file:${dataDir}/commonplace.sqlite` } },
});

// Keep the original SQLite schema and partial indexes so existing data stays usable.
export async function initializeDatabase() {
  const statements = [
    "PRAGMA foreign_keys = ON",
    "CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, password TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP)",
    "CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at BIGINT NOT NULL)",
    "CREATE TABLE IF NOT EXISTS items (id INTEGER PRIMARY KEY, owner_id INTEGER NOT NULL REFERENCES users(id), title TEXT NOT NULL, category TEXT NOT NULL, description TEXT NOT NULL, condition TEXT NOT NULL, location TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP)",
    "CREATE TABLE IF NOT EXISTS requests (id INTEGER PRIMARY KEY, item_id INTEGER NOT NULL REFERENCES items(id), borrower_id INTEGER NOT NULL REFERENCES users(id), start_date TEXT NOT NULL, end_date TEXT NOT NULL, message TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined','returned','cancelled')), created_at TEXT DEFAULT CURRENT_TIMESTAMP)",
    "CREATE UNIQUE INDEX IF NOT EXISTS one_active_loan ON requests(item_id) WHERE status='accepted'",
    "CREATE UNIQUE INDEX IF NOT EXISTS one_pending_request ON requests(item_id, borrower_id) WHERE status='pending'",
  ];
  for (const sql of statements) await prisma.$executeRawUnsafe(sql);
  const sessionColumns = await prisma.$queryRawUnsafe(
    "PRAGMA table_info(sessions)",
  );
  if (
    sessionColumns.find((c) => c.name === "expires_at")?.type.toUpperCase() !==
    "BIGINT"
  ) {
    await prisma.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(
        "CREATE TABLE sessions_new (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at BIGINT NOT NULL)",
      );
      await tx.$executeRawUnsafe(
        "INSERT INTO sessions_new SELECT token, user_id, expires_at FROM sessions",
      );
      await tx.$executeRawUnsafe("DROP TABLE sessions");
      await tx.$executeRawUnsafe("ALTER TABLE sessions_new RENAME TO sessions");
    });
  }
  const columns = await prisma.$queryRawUnsafe("PRAGMA table_info(items)");
  if (!columns.some((c) => c.name === "image_url"))
    await prisma.$executeRawUnsafe(
      "ALTER TABLE items ADD COLUMN image_url TEXT NOT NULL DEFAULT ''",
    );
  if (!columns.some((c) => c.name === "available"))
    await prisma.$executeRawUnsafe(
      "ALTER TABLE items ADD COLUMN available INTEGER NOT NULL DEFAULT 1 CHECK(available IN (0,1))",
    );
}

const itemInclude = {
  owner: { select: { name: true } },
  requests: { where: { status: "accepted" }, select: { id: true } },
};
export async function findItem(id, client = prisma) {
  const item = await client.item.findUnique({
    where: { id },
    include: itemInclude,
  });
  return item && presentItem(item);
}
export function presentItem({ owner, requests, ...item }) {
  return {
    ...item,
    owner_name: owner.name,
    borrowed: Number(requests.length > 0),
  };
}
export { itemInclude };
