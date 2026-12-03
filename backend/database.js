import { DatabaseSync } from "node:sqlite";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
const dataDir = process.env.DATA_DIR || "./data";
mkdirSync(dataDir, { recursive: true });
const db = new DatabaseSync(join(dataDir, "commonplace.sqlite"));
db.exec(`PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;
CREATE TABLE IF NOT EXISTS users (id INTEGER PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, password TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires_at INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS items (id INTEGER PRIMARY KEY, owner_id INTEGER NOT NULL REFERENCES users(id), title TEXT NOT NULL, category TEXT NOT NULL, description TEXT NOT NULL, condition TEXT NOT NULL, location TEXT NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS requests (id INTEGER PRIMARY KEY, item_id INTEGER NOT NULL REFERENCES items(id), borrower_id INTEGER NOT NULL REFERENCES users(id), start_date TEXT NOT NULL, end_date TEXT NOT NULL, message TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined','returned','cancelled')), created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE UNIQUE INDEX IF NOT EXISTS one_active_loan ON requests(item_id) WHERE status='accepted';
CREATE UNIQUE INDEX IF NOT EXISTS one_pending_request ON requests(item_id, borrower_id) WHERE status='pending';`);
// Upgrade databases created before image and manual availability were introduced.
const itemColumns = db
  .prepare("PRAGMA table_info(items)")
  .all()
  .map((column) => column.name);
if (!itemColumns.includes("image_url"))
  db.exec("ALTER TABLE items ADD COLUMN image_url TEXT NOT NULL DEFAULT ''");
if (!itemColumns.includes("available"))
  db.exec(
    "ALTER TABLE items ADD COLUMN available INTEGER NOT NULL DEFAULT 1 CHECK(available IN (0,1))",
  );
export const query = (sql, ...args) => db.prepare(sql).all(...args);
export const get = (sql, ...args) => db.prepare(sql).get(...args);
export const run = (sql, ...args) => db.prepare(sql).run(...args);
export const itemSelect = `SELECT i.*,u.name owner_name, EXISTS(SELECT 1 FROM requests r WHERE r.item_id=i.id AND r.status='accepted') borrowed FROM items i JOIN users u ON u.id=i.owner_id`;
export const requestSelect = `SELECT r.*,i.title item_title,i.category,i.owner_id,u.name borrower_name,o.name owner_name FROM requests r JOIN items i ON i.id=r.item_id JOIN users u ON u.id=r.borrower_id JOIN users o ON o.id=i.owner_id`;
export { db };
