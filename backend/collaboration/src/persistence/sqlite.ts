import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Database } from '@hocuspocus/extension-database';
import { config, log } from '../env.js';

/**
 * Durable Yjs storage with SQLite.
 *
 * One row per notebook document. The Hocuspocus Database extension loads the
 * stored update on first access and writes a merged update when editing stops
 * for the debounce window and when the last client disconnects.
 *
 * Production note: a single SQLite file is not shared across machines. For a
 * horizontally scaled deployment point COLLAB_DB_FILE at a network volume, or
 * swap this module for a managed Postgres/Redis-backed document store. The rest
 * of the server does not need to change.
 */
let database: DatabaseSync | null = null;

function getDatabase(): DatabaseSync {
  if (database) return database;
  const file = resolve(config.databaseFile);
  mkdirSync(dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS documents (
      name TEXT PRIMARY KEY,
      data BLOB NOT NULL,
      updated_at INTEGER NOT NULL
    );
  `);
  database = db;
  log('sqlite ready at', file);
  return db;
}

export function closeDatabase(): void {
  database?.close();
  database = null;
}

export const sqliteExtension = new Database({
  fetch: async ({ documentName }) => {
    const row = getDatabase()
      .prepare('SELECT data FROM documents WHERE name = ?')
      .get(documentName) as { data: Uint8Array } | undefined;
    if (!row) return null;
    return new Uint8Array(row.data);
  },
  store: async ({ documentName, state }) => {
    getDatabase()
      .prepare(
        `INSERT INTO documents (name, data, updated_at) VALUES (?, ?, ?)
         ON CONFLICT(name) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
      )
      .run(documentName, state, Date.now());
  },
});
