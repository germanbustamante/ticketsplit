import { defineConfig } from 'drizzle-kit';

// `npm run db:generate` after any change to src/data/schema.ts: never edit a shipped migration.
export default defineConfig({
  dialect: 'sqlite',
  driver: 'expo',
  schema: './src/data/schema.ts',
  out: './src/data/migrations',
});
