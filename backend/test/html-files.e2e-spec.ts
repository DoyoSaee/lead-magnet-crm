import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createApp, loginAgent, ORIGIN, resetData } from './helpers';

const SAMPLE = '../samples/diet-plan.html';

describe('HTML 등록', () => {
  let app: NestExpressApplication;
  let agent: Awaited<ReturnType<typeof loginAgent>>;

  beforeAll(async () => {
    app = await createApp();
    agent = await loginAgent(app);
  });
  beforeEach(() => resetData(app));
  afterAll(() => app.close());

  it('페이지 제목을 이름으로 등록하고 목록과 상세에서 볼 수 있다', async () => {
    const created = await agent
      .post('/api/html-files')
      .attach('file', SAMPLE)
      .expect(201);
    expect(created.body.name).toBe('4주 다이어트 식단표 무료 배포');
    expect(created.body.fields).toHaveLength(5);
    expect(created.body).not.toHaveProperty('content');

    const list = await agent.get('/api/html-files').expect(200);
    expect(list.body.items).toEqual([
      expect.objectContaining({
        id: created.body.id,
        name: '4주 다이어트 식단표 무료 배포',
        warningCount: 0,
      }),
    ]);
    const detail = await agent
      .get(`/api/html-files/${created.body.id}`)
      .expect(200);
    expect(detail.body).toEqual(created.body);
  });

  it('제목이 없으면 한글 파일 이름을 쓴다', async () => {
    const { body } = await agent
      .post('/api/html-files')
      .attach('file', '../samples/minimal.html', {
        filename: '식단표 신청.html',
      })
      .expect(201);
    expect(body.name).toBe('식단표 신청');
  });

  it('등록할 수 없는 HTML은 이유와 수정 요청을 알려주고 저장하지 않는다', async () => {
    const response = await agent
      .post('/api/html-files')
      .attach('file', Buffer.from('<h1>폼 없음</h1>'), 'a.html')
      .expect(422);
    expect(response.body.errors).toEqual([
      { code: 'NO_FORM', message: expect.any(String), fix: expect.any(String) },
    ]);
    expect((await agent.get('/api/html-files')).body.items).toEqual([]);
  });

  it('HTML이 아닌 파일, 깨진 글자, 큰 파일, 빈 요청을 거부한다', async () => {
    const upload = (data: Buffer, name = 'a.html') =>
      agent.post('/api/html-files').attach('file', data, name);
    await upload(Buffer.from('<form></form>'), 'a.txt').expect(400);
    await upload(Buffer.from([0xb0, 0xa1])).expect(400);
    await upload(Buffer.alloc(2 * 1024 * 1024 + 1, 'a')).expect(413);
    await agent.post('/api/html-files').expect(400);
  });

  it('잘못 등록한 HTML을 지울 수 있다', async () => {
    const { body } = await agent
      .post('/api/html-files')
      .attach('file', '../samples/minimal.html')
      .expect(201);
    const list = await agent.get('/api/html-files').expect(200);
    expect(list.body.items[0]).toMatchObject({ warningCount: 2, inUse: false });
    await agent.delete(`/api/html-files/${body.id}`).expect(204);
    expect((await agent.get('/api/html-files')).body.items).toEqual([]);
    await agent.delete(`/api/html-files/${body.id}`).expect(404);
  });

  it('캠페인에서 쓰는 HTML은 지울 수 없다', async () => {
    const { body } = await agent
      .post('/api/html-files')
      .attach('file', SAMPLE)
      .expect(201);
    await agent
      .post('/api/campaigns')
      .send({ name: '식단표', htmlFileId: body.id })
      .expect(201);
    await agent.delete(`/api/html-files/${body.id}`).expect(409);
    await agent.get(`/api/html-files/${body.id}`).expect(200);
  });

  it('등록한 날짜로 좁히고 20개씩 나눠 보여준다', async () => {
    const prisma = app.get(PrismaService);
    const add = (count: number, createdAt: string) =>
      prisma.htmlFile.createMany({
        data: Array.from({ length: count }, (_, i) => ({
          name: `${createdAt} ${i}`,
          content: '',
          fields: [],
          warnings: [],
          createdAt: new Date(createdAt),
        })),
      });
    // 한국 시간으로 1월 1일 0시 직전과 직후
    await add(1, '2026-12-31T14:59:59Z');
    await add(21, '2026-12-31T15:00:00Z');
    const get = async (query: string) =>
      (await agent.get(`/api/html-files?${query}`).expect(200)).body;

    expect(await get('')).toMatchObject({ total: 22, pageSize: 20 });
    expect((await get('page=2')).items).toHaveLength(2);
    expect((await get('from=2027-01-01')).total).toBe(21);
    expect((await get('to=2026-12-31')).total).toBe(1);
    expect((await get('from=2027-01-01&to=2027-01-01')).total).toBe(21);
    await agent.get('/api/html-files?from=2027-13-01').expect(400);
    await agent.get('/api/html-files?from=2027-W02-3').expect(400);
    await agent.get('/api/html-files?page=0').expect(400);
  });

  it('여러 개를 한 번에 지우되, 캠페인에서 쓰는 것은 남긴다', async () => {
    const upload = async () =>
      (await agent.post('/api/html-files').attach('file', SAMPLE).expect(201))
        .body.id as string;
    const [used, ...unused] = [await upload(), await upload(), await upload()];
    await agent
      .post('/api/campaigns')
      .send({ name: '식단표', htmlFileId: used })
      .expect(201);
    const remove = (ids: unknown) =>
      agent.post('/api/html-files/bulk-delete').send({ ids });

    const { body } = await remove([used, ...unused]).expect(200);
    expect(body).toEqual({ deleted: 2 });
    const list = await agent.get('/api/html-files').expect(200);
    expect(list.body.items).toMatchObject([{ id: used, inUse: true }]);
    await remove([]).expect(400);
    await remove(['1']).expect(400);
  });

  it('미리보기를 격리해서 보낸다', async () => {
    const { body } = await agent
      .post('/api/html-files')
      .attach('file', SAMPLE)
      .expect(201);
    const page = await agent
      .get(`/api/html-files/${body.id}/preview`)
      .expect(200);
    expect(page.headers['content-security-policy']).toContain(
      'sandbox allow-scripts allow-forms;',
    );
    await request(app.getHttpServer())
      .get(`/api/html-files/${body.id}/preview`)
      .expect(401);
  });

  it('로그인하지 않으면 등록하거나 볼 수 없다', async () => {
    const server = app.getHttpServer();
    await request(server)
      .post('/api/html-files')
      .set('Origin', ORIGIN)
      .expect(401);
    await request(server).get('/api/html-files').expect(401);
  });

  it('없는 HTML은 404로 응답한다', async () => {
    await agent
      .get('/api/html-files/00000000-0000-4000-8000-000000000000')
      .expect(404);
  });
});
