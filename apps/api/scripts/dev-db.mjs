// Zero-install local PostgreSQL for development (no Docker required).
// Usage: node scripts/dev-db.mjs   → Postgres 17 on localhost:5455 (postgres/postgres), db "jobtracker".
import EmbeddedPostgres from 'embedded-postgres';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

const dir = join(process.cwd(), '.pgdata');
const pg = new EmbeddedPostgres({
  databaseDir: dir,
  user: 'postgres',
  password: 'postgres',
  port: Number(process.env.PGPORT ?? 5455),
  persistent: true,
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
});

const fresh = !existsSync(join(dir, 'PG_VERSION'));
if (fresh) await pg.initialise();
await pg.start();
await pg.createDatabase('jobtracker').catch(() => {});
console.log('Postgres ready on postgresql://postgres:postgres@localhost:5455/jobtracker');

const stop = async () => { await pg.stop(); process.exit(0); };
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
