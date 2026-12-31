import { execSync } from 'node:child_process';
import { Client } from 'pg';

/** 개발 데이터와 섞이지 않게 테스트 전용 DB를 쓴다. */
export default async function globalSetup() {
  const url = new URL(
    process.env.TEST_DATABASE_URL ??
      'postgresql://crm:crm@localhost:5432/crm_test',
  );
  // 테스트는 데이터를 모두 지우므로 이름에 test가 없는 DB에는 실행하지 않는다.
  if (!url.pathname.includes('test')) {
    throw new Error('TEST_DATABASE_URL의 DB 이름에 test가 들어가야 합니다.');
  }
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
