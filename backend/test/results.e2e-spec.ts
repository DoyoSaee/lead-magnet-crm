import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  createApp,
  loginAgent,
  ORIGIN,
  publishCampaign,
  resetData,
  visitForm,
} from './helpers';

describe('명단과 성과', () => {
  let app: NestExpressApplication;
  let agent: Awaited<ReturnType<typeof loginAgent>>;
  let id: string;
  let slugs: Record<string, string>;

  beforeAll(async () => {
    app = await createApp();
    agent = await loginAgent(app);
  });
  beforeEach(async () => {
    await resetData(app);
    ({ id, slugs } = await publishCampaign(agent));
  });
  afterAll(() => app.close());

  const submit = (
    slug: string,
    { visitId, cookie }: { visitId: string; cookie: string },
    tel: string,
    values: object = {},
  ) =>
    request(app.getHttpServer())
      .post(`/api/public/forms/${slug}/submissions`)
      .set('Origin', ORIGIN)
      .set('Cookie', cookie)
      .send({
        visitId,
        values: { user_nm: ['김지우'], tel: [tel], agree: ['yes'], ...values },
      })
      .expect(204);

  const stats = async (campaignId = id) =>
    (await agent.get(`/api/stats/campaigns/${campaignId}`).expect(200)).body;
  const channel = (body: { channels: { channel: string }[] }, name: string) =>
    body.channels.find((c) => c.channel === name);

  it('방문이 없으면 모든 채널을 0으로, 전환율은 null로 보여준다', async () => {
    const zero = {
      visits: 0,
      visitors: 0,
      submissions: 0,
      convertedVisitors: 0,
      conversionRate: null,
    };
    const body = await stats();
    expect(body.total).toEqual(zero);
    expect(body.channels).toEqual(
      ['INSTAGRAM', 'X', 'YOUTUBE', 'THREADS'].map((name) => ({
        channel: name,
        ...zero,
      })),
    );
  });

  it('같은 방문자가 다시 오면 방문만 늘고 전환율은 방문자로 계산한다', async () => {
    const a = await visitForm(app, slugs.YOUTUBE);
    await visitForm(app, slugs.YOUTUBE, a.cookie);
    await visitForm(app, slugs.YOUTUBE, a.cookie);
    await visitForm(app, slugs.YOUTUBE);
    await submit(slugs.YOUTUBE, a, '01011112222');

    const expected = {
      visits: 4,
      visitors: 2,
      submissions: 1,
      convertedVisitors: 1,
      conversionRate: 0.5,
    };
    const body = await stats();
    expect(channel(body, 'YOUTUBE')).toEqual({
      channel: 'YOUTUBE',
      ...expected,
    });
    expect(body.total).toEqual(expected);
  });

  it('여러 채널로 온 방문자는 전체에서 한 명으로 세고, 신청은 제출한 채널에만 센다', async () => {
    const first = await visitForm(app, slugs.INSTAGRAM);
    const second = await visitForm(app, slugs.YOUTUBE, first.cookie);
    await submit(slugs.YOUTUBE, second, '01011112222');

    const body = await stats();
    expect(channel(body, 'INSTAGRAM')).toMatchObject({
      visitors: 1,
      submissions: 0,
      conversionRate: 0,
    });
    expect(channel(body, 'YOUTUBE')).toMatchObject({
      visitors: 1,
      submissions: 1,
      conversionRate: 1,
    });
    expect(body.total).toMatchObject({
      visits: 2,
      visitors: 1,
      submissions: 1,
      conversionRate: 1,
    });
  });

  it('한 사람이 다른 연락처로 두 번 신청해도 전환율은 100%를 넘지 않는다', async () => {
    const visitor = await visitForm(app, slugs.X);
    await submit(slugs.X, visitor, '01011112222');
    await submit(slugs.X, visitor, '01033334444');
    expect((await stats()).total).toMatchObject({
      visits: 1,
      submissions: 2,
      convertedVisitors: 1,
      conversionRate: 1,
    });
  });

  it('캠페인별 성과를 섞지 않고, 배포하지 않은 캠페인은 뺀다', async () => {
    const other = await publishCampaign(agent);
    await visitForm(app, other.slugs.X);
    const files = await agent.get('/api/html-files').expect(200);
    const draft = await agent
      .post('/api/campaigns')
      .send({ name: '작성 중', htmlFileId: files.body.items[0].id })
      .expect(201);

    const { body } = await agent.get('/api/stats/campaigns').expect(200);
    expect(
      Object.fromEntries(
        body.map((c: { campaignId: string; visits: number }) => [
          c.campaignId,
          c.visits,
        ]),
      ),
    ).toEqual({ [id]: 0, [other.id]: 1 });
    await agent.get(`/api/stats/campaigns/${draft.body.id}`).expect(404);
  });

  it('명단에 채널과 추가 항목을 최근 순서로 보여준다', async () => {
    await submit(
      slugs.INSTAGRAM,
      await visitForm(app, slugs.INSTAGRAM),
      '010-1111-2222',
      { exercise: ['some'] },
    );
    await submit(
      slugs.THREADS,
      await visitForm(app, slugs.THREADS),
      '010-3333-4444',
    );

    const { body } = await agent
      .get(`/api/campaigns/${id}/submissions`)
      .expect(200);
    expect(body).toMatchObject({ total: 2, page: 1 });
    expect(body.items).toEqual([
      expect.objectContaining({
        phone: '01033334444',
        channel: 'THREADS',
        extra: [],
      }),
      expect.objectContaining({
        name: '김지우',
        phone: '01011112222',
        channel: 'INSTAGRAM',
        extra: [{ label: '운동 경험', values: ['가끔'] }],
      }),
    ]);
  });

  it('명단을 채널로 거르고, 없는 채널은 거부한다', async () => {
    const visitor = await visitForm(app, slugs.X);
    await submit(slugs.X, visitor, '010-1111-2222');
    await submit(slugs.X, visitor, '010-3333-4444');
    const other = await visitForm(app, slugs.YOUTUBE);
    await submit(slugs.YOUTUBE, other, '010-5555-6666');

    const from = (channel: string) =>
      agent.get(`/api/campaigns/${id}/submissions?channel=${channel}`);
    const x = await from('X').expect(200);
    expect(x.body.total).toBe(2);
    expect(x.body.items.map((s: { phone: string }) => s.phone)).toEqual([
      '01033334444',
      '01011112222',
    ]);
    const threads = await from('THREADS').expect(200);
    expect(threads.body).toMatchObject({ total: 0, items: [] });
    await from('TIKTOK').expect(400);
  });

  it('명단을 50명씩 나눈다', async () => {
    const { visitId } = await visitForm(app, slugs.X);
    await app.get(PrismaService).submission.createMany({
      data: Array.from({ length: 51 }, (_, i) => ({
        campaignId: id,
        visitId,
        dedupKey: `key-${i}`,
      })),
    });
    const page = (n: number | string) =>
      agent.get(`/api/campaigns/${id}/submissions?page=${n}`);
    const first = await page(1).expect(200);
    const second = await page(2).expect(200);
    expect(first.body.items).toHaveLength(50);
    expect(second.body.items).toHaveLength(1);
    expect(second.body.total).toBe(51);
    await page(0).expect(400);
    await page('abc').expect(400);
  });

  it('로그인하지 않으면 명단과 성과를 볼 수 없다', async () => {
    const server = app.getHttpServer();
    await request(server).get(`/api/campaigns/${id}/submissions`).expect(401);
    await request(server).get('/api/stats/campaigns').expect(401);
    await request(server).get(`/api/stats/campaigns/${id}`).expect(401);
  });
});
