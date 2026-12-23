import { hasDatabaseUrl } from './pool.js';
import { MemoryRepository } from './memory.js';
import { PostgresRepository } from './postgres.js';
import type { Repository } from './repository.types.js';

let repository: Repository | null = null;

export async function getRepository(): Promise<Repository> {
  if (repository) return repository;

  if (hasDatabaseUrl()) {
    const pgRepo = new PostgresRepository();
    await pgRepo.init();
    repository = pgRepo;
    console.log('✓ Connected to Neon PostgreSQL database.');
  } else {
    const memRepo = new MemoryRepository();
    await memRepo.init();
    repository = memRepo;
    console.log('! DATABASE_URL not set — running with seeded in-memory demo store.');
    console.log('  Add your Neon Postgres connection string in server/.env to persist data.');
  }

  return repository;
}
