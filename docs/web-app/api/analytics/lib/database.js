import fs from 'fs'
import path from 'path'
import { DatabaseSync } from 'node:sqlite'

const DATABASE_FILE = path.join('docs/web-app', 'data', 'analytics.sqlite')

let database = null

// One SQLite file, opened once by each worker. WAL lets them read while one of them
// writes, and a writer that finds the file busy waits instead of failing.
export default function openDatabase() {
  if (database) {
    return database
  }
  fs.mkdirSync(path.dirname(DATABASE_FILE), { recursive: true })
  const db = new DatabaseSync(DATABASE_FILE)
  db.exec(/*sql*/'PRAGMA busy_timeout = 5000')
  db.exec(/*sql*/'PRAGMA journal_mode = WAL')
  db.exec(/*sql*/'PRAGMA synchronous = NORMAL')
  db.exec(/*sql*/`
    CREATE TABLE IF NOT EXISTS visits (
      id INTEGER PRIMARY KEY,
      time INTEGER NOT NULL,
      page TEXT NOT NULL,
      visitor TEXT NOT NULL,
      source TEXT,
      referrer TEXT,
      country TEXT,
      browser TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS visits_by_time ON visits (time);
    CREATE INDEX IF NOT EXISTS visits_by_visitor ON visits (visitor, time);
    CREATE TABLE IF NOT EXISTS salts (
      day TEXT PRIMARY KEY,
      salt TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sign_in_attempts (
      address TEXT NOT NULL,
      time INTEGER NOT NULL
    );
  `)
  database = db
  return database
}
