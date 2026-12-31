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

/** HTML을 등록하고 테스트 신청을 거쳐 배포한다. 채널별 slug를 돌려준다. */
export async function publishCampaign(
  agent: Awaited<ReturnType<typeof loginAgent>>,
) {
  const html = await agent
    .post('/api/html-files')
    .attach('file', '../samples/diet-plan.html')
    .expect(201);
  const { id } = (
    await agent
      .post('/api/campaigns')
      .send({ name: '1월 식단표', htmlFileId: html.body.id })
      .expect(201)
  ).body as { id: string };
  await agent
    .post(`/api/campaigns/${id}/test-submission`)
    .send({ values: { user_nm: ['테스트'], tel: ['01000000000'] } })
    .expect(200);
  const { links } = (
    await agent.post(`/api/campaigns/${id}/publish`).expect(200)
  ).body as { links: { channel: string; url: string }[] };
  const slugs = Object.fromEntries(
    links.map((link) => [link.channel, link.url.split('/').pop()!]),
  );
  return { id, slugs };
}
