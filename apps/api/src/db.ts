import { DatabaseSync } from 'node:sqlite'

/**
 * Schema migrations, applied in order and tracked with `PRAGMA user_version`. Never edit a
 * migration that has shipped: append a new one. Back up `/data` before deploying a new migration
 * (docs/deploy.md).
 */
const migrations: readonly string[] = [
  `
  CREATE TABLE user (
    id INTEGER PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE TABLE session (
    token_hash TEXT PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES user(id) ON DELETE CASCADE,
    expires_at INTEGER NOT NULL,
    created_at INTEGER NOT NULL
  );
  CREATE INDEX session_user ON session(user_id);
  CREATE TABLE event (
    server_seq INTEGER PRIMARY KEY AUTOINCREMENT,
    id TEXT NOT NULL UNIQUE,
    user_id INTEGER NOT NULL REFERENCES user(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    payload TEXT NOT NULL,
    occurred_at TEXT NOT NULL,
    device_id TEXT NOT NULL,
    received_at INTEGER NOT NULL
  );
  CREATE INDEX event_user_seq ON event(user_id, server_seq);
  `,
]

/** Opens (or creates) the database, enables WAL and foreign keys, and migrates it. */
export function openDatabase(path: string): DatabaseSync {
  const db = new DatabaseSync(path)
  db.exec('PRAGMA journal_mode = WAL')
  db.exec('PRAGMA foreign_keys = ON')
  db.exec('PRAGMA busy_timeout = 5000')
  migrate(db)
  return db
}

function migrate(db: DatabaseSync): void {
  const { user_version: version } = db.prepare('PRAGMA user_version').get() as { user_version: number }
  for (let index = version; index < migrations.length; index++) {
    transaction(db, () => {
      db.exec(migrations[index] as string)
      db.exec(`PRAGMA user_version = ${index + 1}`)
    })
  }
}

export function transaction<T>(db: DatabaseSync, run: () => T): T {
  db.exec('BEGIN IMMEDIATE')
  try {
    const result = run()
    db.exec('COMMIT')
    return result
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
