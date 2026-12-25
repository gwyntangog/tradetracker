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
      kind TEXT NOT NULL CHECK (kind IN ('card', 'cash', 'custom', 'sealed')),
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
  migrateLedgerTables(db);
  return db;
}

function columnNames(db: DatabaseSync, table: string) {
  return (db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map(
    (column) => column.name,
  );
}

function addColumnIfMissing(
  db: DatabaseSync,
  table: string,
  column: string,
  definition: string,
) {
  if (!columnNames(db, table).includes(column)) {
    db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  }
}

function migrateTradeItemKinds(db: DatabaseSync) {
  const row = db
    .prepare(
      `SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'trade_items'`,
    )
    .get() as { sql: string } | undefined;

  if (!row || row.sql.includes("'sealed'")) return;

  db.exec("PRAGMA foreign_keys = OFF");
  db.exec(`
    CREATE TABLE trade_items_new (
      id TEXT PRIMARY KEY,
      trade_id TEXT NOT NULL,
      kind TEXT NOT NULL CHECK (kind IN ('card', 'cash', 'custom', 'sealed')),
      direction TEXT NOT NULL CHECK (direction IN ('gave', 'got')),
      card_id TEXT,
      card_name TEXT,
      card_image TEXT,
      local_id TEXT,
      finish TEXT,
      quantity INTEGER NOT NULL DEFAULT 1,
      cash_amount REAL,
      FOREIGN KEY (trade_id) REFERENCES trades(id) ON DELETE CASCADE
    );
  `);

  const columns = columnNames(db, "trade_items");
  const imageSelect = columns.includes("card_image") ? "card_image" : "NULL";
  const localIdSelect = columns.includes("local_id") ? "local_id" : "NULL";
  const finishSelect = columns.includes("finish") ? "finish" : "NULL";

  db.exec(`
    INSERT INTO trade_items_new (
      id, trade_id, kind, direction, card_id, card_name, card_image, local_id, finish, quantity, cash_amount
    )
    SELECT
      id, trade_id, kind, direction, card_id, card_name, ${imageSelect}, ${localIdSelect}, ${finishSelect}, quantity, cash_amount
    FROM trade_items;
  `);
  db.exec(`
    DROP TABLE trade_items;
    ALTER TABLE trade_items_new RENAME TO trade_items;
  `);
  db.exec("PRAGMA foreign_keys = ON");
}

function migrateLedgerTables(db: DatabaseSync) {
  addColumnIfMissing(db, "trades", "kind", "TEXT NOT NULL DEFAULT 'trade'");
  addColumnIfMissing(db, "trade_items", "card_image", "TEXT");
  addColumnIfMissing(db, "trade_items", "local_id", "TEXT");
  addColumnIfMissing(db, "trade_items", "finish", "TEXT");
  addColumnIfMissing(db, "binder_cards", "quantity", "INTEGER NOT NULL DEFAULT 1");
  addColumnIfMissing(db, "binder_cards", "card_image", "TEXT");
  addColumnIfMissing(db, "binder_cards", "local_id", "TEXT");
  addColumnIfMissing(db, "binder_cards", "finish", "TEXT");
  addColumnIfMissing(db, "binder_cards", "hidden", "INTEGER NOT NULL DEFAULT 0");
  addColumnIfMissing(db, "users", "display_name", "TEXT");
  db.exec(`
    CREATE UNIQUE INDEX IF NOT EXISTS users_display_name_unique
    ON users(display_name COLLATE NOCASE)
    WHERE display_name IS NOT NULL AND display_name != '';
  `);
  db.exec(`
    CREATE TABLE IF NOT EXISTS prize_pack_cards (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      set_name TEXT,
      set_code TEXT,
      local_id TEXT,
      image TEXT,
      finishes TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );
  `);
  db.exec(`
    CREATE TABLE IF NOT EXISTS catalog_meta (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);
  db.exec(`
    CREATE TABLE IF NOT EXISTS friendships (
      id TEXT PRIMARY KEY,
      requester_id TEXT NOT NULL,
      addressee_id TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('pending', 'accepted')),
      created_at TEXT NOT NULL,
      UNIQUE (requester_id, addressee_id),
      FOREIGN KEY (requester_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (addressee_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);
  migrateTradeItemKinds(db);
}

export function getDb() {
  const globalDb = globalThis as GlobalDb;
  if (!globalDb.tradetrackerDb) {
    globalDb.tradetrackerDb = createDb();
  } else {
    migrateUsersTable(globalDb.tradetrackerDb);
    migrateLedgerTables(globalDb.tradetrackerDb);
  }
  return globalDb.tradetrackerDb;
}
