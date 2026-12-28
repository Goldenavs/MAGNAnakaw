import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

export const DATABASE_NAME = 'magnanakaw.db';

let dbInstance: SQLiteDatabase | null = null;

/**
 * Returns the singleton synchronous SQLite database connection,
 * configured with foreign keys enforced and WAL journal mode.
 */
export function getDb(): SQLiteDatabase {
  if (!dbInstance) {
    const db = openDatabaseSync(DATABASE_NAME);
    db.execSync('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
    dbInstance = db;
  }
  return dbInstance;
}

/**
 * Resets the cached singleton handle (intended for tests or clean re-open).
 */
export function resetDbInstance(): void {
  dbInstance = null;
}
