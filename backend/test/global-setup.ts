import { execSync } from 'node:child_process';
import { Client } from 'pg';

/** 테스트는 데이터를 모두 지우므로 다른 DB를 쓰지 못하게 주소를 고정한다. */
export default async function globalSetup() {
  const url = new URL('postgresql://crm:crm@localhost:5432/crm_test');
  process.env.DATABASE_URL = url.href;
  process.env.ADMIN_EMAIL = 'admin@example.com';
  process.env.ADMIN_PASSWORD = 'test-password';
  process.env.APP_ORIGIN = 'http://localhost:3000';

  await createDatabaseIfMissing(url);
  execSync('npx prisma migrate deploy', { stdio: 'pipe', env: process.env });
}

async function createDatabaseIfMissing(url: URL) {
  const name = url.pathname.slice(1);
  const adminUrl = new URL(url);
  adminUrl.pathname = '/postgres';
  const client = new Client({ connectionString: adminUrl.href });
  await client.connect();
  try {
    const { rowCount } = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [name],
    );
    if (!rowCount) {
      await client.query(`CREATE DATABASE ${client.escapeIdentifier(name)}`);
    }
  } finally {
    await client.end();
  }
}
