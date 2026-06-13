import Database from "better-sqlite3";
import { drizzle } from "drizzle-orm/better-sqlite3";
import * as schema from "./schema";
import path from "path";
import fs from "fs";

const DB_PATH = path.join(process.cwd(), "data", "polls.db");

// Ensure data directory exists
const dataDir = path.join(process.cwd(), "data");
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const sqlite = new Database(DB_PATH);
sqlite.pragma("journal_mode = WAL");
sqlite.pragma("foreign_keys = ON");

// Create tables if they don't exist
sqlite.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT NOT NULL UNIQUE,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS polls (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    description TEXT DEFAULT '',
    type TEXT NOT NULL DEFAULT 'single',
    visibility TEXT NOT NULL DEFAULT 'public',
    start_time INTEGER,
    end_time INTEGER,
    is_active INTEGER DEFAULT 1,
    created_at INTEGER DEFAULT (unixepoch())
  );

  CREATE TABLE IF NOT EXISTS options (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    poll_id INTEGER NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    sort_order INTEGER DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS votes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    poll_id INTEGER NOT NULL REFERENCES polls(id) ON DELETE CASCADE,
    option_id INTEGER REFERENCES options(id) ON DELETE CASCADE,
    open_text TEXT,
    voter_id INTEGER REFERENCES users(id),
    voter_fingerprint TEXT,
    voter_ip TEXT,
    voted_at INTEGER DEFAULT (unixepoch())
  );
`);

// Add new columns to existing polls table if missing
try {
  sqlite.exec(`ALTER TABLE polls ADD COLUMN user_id INTEGER REFERENCES users(id)`);
} catch {
  // Column already exists
}
try {
  sqlite.exec(`ALTER TABLE polls ADD COLUMN visibility TEXT NOT NULL DEFAULT 'public'`);
} catch {
  // Column already exists
}
try {
  sqlite.exec(`ALTER TABLE votes ADD COLUMN voter_id INTEGER REFERENCES users(id)`);
} catch {
  // Column already exists
}

export const db = drizzle(sqlite, { schema });
