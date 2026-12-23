import dotenv from 'dotenv';
import { closePool, hasDatabaseUrl } from './pool.js';
import { PostgresRepository } from './postgres.js';

dotenv.config();

async function main() {
  if (!hasDatabaseUrl()) {
    console.error('Please set DATABASE_URL in server/.env before running db:seed.');
    process.exit(1);
  }
  const repo = new PostgresRepository();
  await repo.seed();
  console.log('✓ Neon PostgreSQL database seeded.');
  await closePool();
}

main().catch((err) => {
  console.error('Failed to seed database:', err);
  process.exit(1);
});
