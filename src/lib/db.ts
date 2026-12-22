import "server-only";

import { mkdirSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const dataDir = path.join(process.cwd(), "data");
const dbPath = path.join(dataDir, "tradetracker.db");

type GlobalDb = typeof globalThis & {
  tradetrackerDb?: DatabaseSync;
};

type ColumnInfo = {
  name: string;
  notnull: number;
};

function migrateUsersTable(db: DatabaseSync) {
  const columns = db.prepare(`PRAGMA table_info(users)`).all() as ColumnInfo[];
  if (columns.length === 0) return;

  const passwordColumn = columns.find((column) => column.name === "password_hash");
  const hasGoogleId = columns.some((column) => column.name === "google_id");
  const passwordRequired = passwordColumn?.notnull === 1;

  if (hasGoogleId && !passwordRequired) return;

  db.exec("PRAGMA foreign_keys = OFF");
  db.exec(`
    CREATE TABLE users_new (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT,
      google_id TEXT UNIQUE,
      created_at TEXT NOT NULL
    );
  `);

  if (hasGoogleId) {
    db.exec(`
      INSERT INTO users_new (id, email, password_hash, google_id, created_at)
      SELECT id, email, password_hash, google_id, created_at FROM users;
    `);
  } else {
    db.exec(`
      INSERT INTO users_new (id, email, password_hash, created_at)
      SELECT id, email, password_hash, created_at FROM users;
    `);
  }

  db.exec(`
    DROP TABLE users;
    ALTER TABLE users_new RENAME TO users;
  `);
  db.exec("PRAGMA foreign_keys = ON");
}

function createDb() {
  mkdirSync(dataDir, { recursive: true });
  const db = new DatabaseSync(dbPath);
  db.exec("PRAGMA foreign_keys = ON");
  db.exec("PRAGMA journal_mode = WAL");
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT,
      google_id TEXT UNIQUE,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS trades (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      traded_on TEXT NOT NULL,
      counterparty TEXT,
      place TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS trade_items (
      id TEXT PRIMARY KEY,
      trade_id TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('card', 'cash')),
      direction TEXT NOT NULL CHECK (direction IN ('gave', 'got')),
      card_id TEXT,
      card_name TEXT,
      quantity INTEGER NOT NULL DEFAULT 1,
      cash_amount REAL,
      FOREIGN KEY (trade_id) REFERENCES trades(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS binder_cards (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      card_id TEXT NOT NULL,
      card_name TEXT,
      status TEXT NOT NULL CHECK (status IN ('for_trade', 'traded', 'received')),
      condition TEXT,
      notes TEXT,
      trade_id TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (trade_id) REFERENCES trades(id) ON DELETE SET NULL
    );
  `);
  migrateUsersTable(db);
  return db;
}

export function getDb() {
  const globalDb = globalThis as GlobalDb;
  if (!globalDb.tradetrackerDb) {
    globalDb.tradetrackerDb = createDb();
  } else {
    migrateUsersTable(globalDb.tradetrackerDb);
  }
  return globalDb.tradetrackerDb;
}
