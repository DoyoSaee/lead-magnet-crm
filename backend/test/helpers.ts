import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/app.setup';
import { PrismaService } from '../src/prisma/prisma.service';

export const ORIGIN = 'http://localhost:3000';
export const CREDENTIALS = {
  email: 'admin@example.com',
  password: 'test-password',
};

export async function createApp(): Promise<NestExpressApplication> {
  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = module.createNestApplication<NestExpressApplication>();
  setupApp(app);
  await app.init();
  return app;
}

export const cookieOf = (response: request.Response) =>
  (response.headers['set-cookie'] as unknown as string[])[0];

/** 로그인한 운영자로 요청을 보낸다. */
export async function loginAgent(app: NestExpressApplication) {
  const response = await request(app.getHttpServer())
    .post('/api/auth/login')
    .set('Origin', ORIGIN)
    .send(CREDENTIALS)
    .expect(200);
  return request
    .agent(app.getHttpServer())
    .set('Origin', ORIGIN)
    .set('Cookie', cookieOf(response));
}

/** 운영자 계정만 남기고 모두 지운다. */
export async function resetData(app: NestExpressApplication) {
  await app.get(PrismaService)
    .$executeRaw`TRUNCATE html_files, campaigns CASCADE`;
}
