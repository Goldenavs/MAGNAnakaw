import type { SQLiteDatabase } from 'expo-sqlite';
import { getDb } from './client';
import { runMigrations } from './migrations';
import { seedDatabase } from './seed';

export * from './types';
export * from './client';
export * from './migrations';
export * from './seed';
export * from './repositories';

/**
 * Opens the singleton database, runs pending schema migrations,
 * and idempotently seeds curriculum, grades, default grading components,
 * and app settings.
 */
export function initDatabase(): SQLiteDatabase {
  const db = getDb();
  runMigrations(db);
  seedDatabase(db);
  return db;
}
