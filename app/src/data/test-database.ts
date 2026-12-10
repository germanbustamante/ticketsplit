import path from 'node:path';

import { drizzle } from 'drizzle-orm/sql-js';
import { migrate } from 'drizzle-orm/sql-js/migrator';
import initSqlJs from 'sql.js';

import type { Database } from './bill-repository';
import * as schema from './schema';

/**
 * A fresh in-memory SQLite database with the app's real migrations applied, for tests. sql.js is
 * SQLite compiled to WebAssembly, so the SQL under test is the SQL the phone runs.
 */
export async function createTestDatabase(): Promise<Database> {
  const SQL = await initSqlJs();
  const sqlite = new SQL.Database();
  sqlite.run('PRAGMA foreign_keys = ON');
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: path.join(__dirname, 'migrations') });
  return db as unknown as Database;
}
