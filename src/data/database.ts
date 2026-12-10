import { drizzle, type ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite';
import { openDatabaseSync } from 'expo-sqlite';

import * as schema from './schema';

export type AppDatabase = ExpoSQLiteDatabase<typeof schema>;

let database: AppDatabase | undefined;

/** The app's one SQLite database, opened on first use. */
export function getDatabase(): AppDatabase {
  if (!database) {
    const sqlite = openDatabaseSync('ticketsplit.db');
    // SQLite leaves foreign keys off per connection; the schema relies on them for cascades.
    sqlite.execSync('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL;');
    database = drizzle(sqlite, { schema });
  }
  return database;
}
