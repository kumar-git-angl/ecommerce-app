import dotenv from 'dotenv';
import { closePool, hasDatabaseUrl } from './pool.js';
import { PostgresRepository } from './postgres.js';

dotenv.config();

async function main() {
  if (!hasDatabaseUrl()) {
    console.error('Please set DATABASE_URL in server/.env before running db:init.');
    process.exit(1);
  }
  const repo = new PostgresRepository();
  await repo.init();
  console.log('✓ Neon PostgreSQL schema initialized and seeded.');
  await closePool();
}

main().catch((err) => {
  console.error('Failed to initialize database:', err);
  process.exit(1);
});
