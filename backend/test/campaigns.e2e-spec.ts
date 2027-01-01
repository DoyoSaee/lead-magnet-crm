import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createApp, loginAgent, resetData } from './helpers';

const VALUES = {
  user_nm: ['김지우'],
  tel: ['010-1234-5678'],
  goal_weight: ['55'],
  agree: ['yes'],
};

describe('캠페인', () => {
  let app: NestExpressApplication;
  let agent: Awaited<ReturnType<typeof loginAgent>>;
  let htmlFileId: string;

  const upload = async (file: string | Buffer) =>
    (
      await agent
        .post('/api/html-files')
        .attach('file', file, 'form.html')
        .expect(201)
    ).body.id as string;
  const create = async (html = htmlFileId) =>
    (
      await agent
        .post('/api/campaigns')
        .send({ name: '1월 식단표', htmlFileId: html })
        .expect(201)
    ).body;
  const test = (id: string, values: object = VALUES) =>
    agent.post(`/api/campaigns/${id}/test-submission`).send({ values });
  const publish = (id: string) => agent.post(`/api/campaigns/${id}/publish`);

  beforeAll(async () => {
    app = await createApp();
    agent = await loginAgent(app);
  });
  beforeEach(async () => {
    await resetData(app);
    htmlFileId = await upload('../samples/diet-plan.html');
  });
  afterAll(() => app.close());

  it('만들면 입력칸을 미리 연결한다', async () => {
    const campaign = await create();
    expect(campaign.mapping).toEqual([
      { key: 'user_nm', target: 'NAME' },
      { key: 'tel', target: 'PHONE' },
      { key: 'goal_weight', target: 'EXTRA' },
      { key: 'exercise', target: 'EXTRA' },
    ]);
    expect(campaign).toMatchObject({
      dedupField: 'PHONE',
      testedAt: null,
      publishedAt: null,
      links: [],
    });
  });

  it('연결 → 테스트 신청 → 배포하면 채널 링크 4개가 생긴다', async () => {
    const { id } = await create();
    await agent
      .put(`/api/campaigns/${id}/mapping`)
      .send({
        mapping: [
          { key: 'user_nm', target: 'NAME' },
          { key: 'tel', target: 'PHONE' },
          { key: 'goal_weight', target: 'EXTRA' },
        ],
        dedupField: 'PHONE',
      })
      .expect(200);

    const tested = await test(id).expect(200);
    expect(tested.body).toEqual({
      name: '김지우',
      phone: '01012345678',
      email: null,
      extra: { goal_weight: '55' },
    });

    const { links } = (await publish(id).expect(200)).body;
    expect(links.map((l: { channel: string }) => l.channel)).toEqual([
      'INSTAGRAM',
      'X',
      'YOUTUBE',
      'THREADS',
    ]);
    const urls = links.map((l: { url: string }) => l.url);
    expect(new Set(urls).size).toBe(4);
    expect(urls[0]).toMatch(/^http:\/\/localhost:3000\/f\/[0-9a-f]{10}$/);
  });

  it('테스트 신청 전에는 배포할 수 없다', async () => {
    const { id } = await create();
    await publish(id).expect(409);
    await test(id, { ...VALUES, tel: ['없음'] }).expect(422);
    await publish(id).expect(409);
  });

  it('테스트한 뒤 연결이나 HTML을 바꾸면 다시 테스트해야 한다', async () => {
    const { id, mapping } = await create();
    await test(id).expect(200);
    await agent
      .put(`/api/campaigns/${id}/mapping`)
      .send({ mapping, dedupField: 'PHONE' })
      .expect(200);
    await publish(id).expect(409);

    await test(id).expect(200);
    const other = await upload('../samples/minimal.html');
    const changed = await agent
      .put(`/api/campaigns/${id}`)
      .send({ name: '새 이름', htmlFileId: other })
      .expect(200);
    expect(changed.body).toMatchObject({ name: '새 이름', testedAt: null });
    expect(changed.body.mapping[0].key).toBe('field_1');
    await publish(id).expect(409);
  });

  it('이름만 바꾸면 테스트 결과를 유지한다', async () => {
    const { id } = await create();
    await test(id).expect(200);
    await agent
      .put(`/api/campaigns/${id}`)
      .send({ name: '새 이름', htmlFileId })
      .expect(200);
    await publish(id).expect(200);
  });

  it('배포한 뒤에는 이름과 마감일만 바꾸고, 폼은 바로 바꾸거나 다시 배포할 수 없다', async () => {
    const { id, mapping } = await create();
    await test(id).expect(200);
    await publish(id).expect(200);
    const other = await upload('../samples/diet-plan.html');
    await agent
      .put(`/api/campaigns/${id}`)
      .send({ name: '변경', htmlFileId: other })
      .expect(409);
    await agent
      .put(`/api/campaigns/${id}`)
      .send({ name: '새 이름', htmlFileId, deadline: '2099-01-10' })
      .expect(200);
    await agent
      .put(`/api/campaigns/${id}`)
      .send({ name: '새 이름', htmlFileId })
      .expect(200);
    await agent
      .put(`/api/campaigns/${id}/mapping`)
      .send({ mapping, dedupField: 'PHONE' })
      .expect(409);
    await test(id).expect(409);
    await publish(id).expect(409);
    const { body } = await agent.get(`/api/campaigns/${id}`).expect(200);
    expect(body).toMatchObject({
      name: '새 이름',
      deadline: '2099-01-10',
    });
    expect(body.links).toHaveLength(4);
  });

  it('동시에 배포해도 링크는 한 번만 만든다', async () => {
    const { id } = await create();
    await test(id).expect(200);
    const statuses = (await Promise.all([publish(id), publish(id)])).map(
      (r) => r.status,
    );
    expect(statuses.sort((a, b) => a - b)).toEqual([200, 409]);
    const { body } = await agent.get(`/api/campaigns/${id}`);
    expect(body.links).toHaveLength(4);
  });

  it.each([
    ['HTML에 없는 입력칸', [{ key: 'nope', target: 'EXTRA' }], null],
    [
      '연락처를 두 칸에 연결',
      [
        { key: 'tel', target: 'PHONE' },
        { key: 'user_nm', target: 'PHONE' },
      ],
      'PHONE',
    ],
    ['체크박스를 이름으로 연결', [{ key: 'agree', target: 'NAME' }], null],
    ['연결하지 않은 중복 기준', [{ key: 'tel', target: 'PHONE' }], 'EMAIL'],
  ])('%s은(는) 거부한다', async (_, mapping, dedupField) => {
    const { id } = await create();
    await agent
      .put(`/api/campaigns/${id}/mapping`)
      .send({ mapping, dedupField })
      .expect(422);
  });

  it('연락처나 이메일이 없으면 테스트할 수 없다', async () => {
    const html = await upload(
      Buffer.from('<form><input name="memo"><button>신청</button></form>'),
    );
    const { id, dedupField } = await create(html);
    expect(dedupField).toBeNull();
    await test(id, { memo: ['a'] }).expect(422);
  });

  it('미리보기를 격리 설정과 함께 보낸다', async () => {
    const { id } = await create();
    const page = await agent.get(`/api/campaigns/${id}/preview`).expect(200);
    const policy = page.headers['content-security-policy'];
    expect(policy).toContain('sandbox allow-scripts allow-forms;');
    expect(policy).not.toContain('allow-same-origin');
    expect(policy).toContain("connect-src 'none'");
    expect(policy).toContain("form-action 'none'");
    expect(policy).toContain('frame-ancestors http://localhost:3000');
    expect(page.text).toContain('lead-form:submit');
  });

  it('마감일을 정하고 없앨 수 있고, 지난 날이나 없는 날은 거부한다', async () => {
    const send = (deadline: unknown) =>
      agent
        .post('/api/campaigns')
        .send({ name: '1월 식단표', htmlFileId, deadline });
    const { body } = await send('2099-01-10').expect(201);
    expect(body).toMatchObject({
      deadline: '2099-01-10',
      closedAt: null,
      closed: false,
    });
    const cleared = await agent
      .put(`/api/campaigns/${body.id}`)
      .send({ name: '1월 식단표', htmlFileId, deadline: null })
      .expect(200);
    expect(cleared.body.deadline).toBeNull();

    await send('2020-01-10').expect(400);
    await send('2099-02-30').expect(400);
    await send('2099-01-10T00:00:00Z').expect(400);
    await send('2099-W02-3').expect(400);
  });

  it('모집 기간을 정하고, 마감일보다 늦은 시작일은 거부한다', async () => {
    const basics = { name: '1월 식단표', htmlFileId };
    const { body } = await agent
      .post('/api/campaigns')
      .send({ ...basics, startDate: '2099-01-05', deadline: '2099-01-10' })
      .expect(201);
    expect(body).toMatchObject({
      startDate: '2099-01-05',
      deadline: '2099-01-10',
      upcoming: true,
    });
    const update = (dates: object) =>
      agent.put(`/api/campaigns/${body.id}`).send({ ...basics, ...dates });
    // 한쪽만 보내도 저장된 다른 쪽과 견준다.
    await update({ startDate: '2099-01-11' }).expect(400);
    await update({ deadline: '2099-01-04' }).expect(400);
    await update({ startDate: '2099-02-30' }).expect(400);
    const moved = await update({ startDate: '2099-01-10' }).expect(200);
    expect(moved.body).toMatchObject({
      startDate: '2099-01-10',
      deadline: '2099-01-10',
    });
    const cleared = await update({ startDate: null }).expect(200);
    expect(cleared.body).toMatchObject({
      startDate: null,
      deadline: '2099-01-10',
      upcoming: false,
    });
  });

  it('작성하는 사이에 마감일이 지나면 공개하지 않는다', async () => {
    const { id } = await create();
    await test(id).expect(200);
    await app
      .get(PrismaService)
      .form.updateMany({ data: { deadline: new Date('2020-01-10') } });
    const { body } = await publish(id).expect(409);
    expect(body.message).toContain('마감일');
  });

  it('공개하지 않은 캠페인은 모집을 끝낼 수 없다', async () => {
    const { id } = await create();
    await agent
      .put(`/api/campaigns/${id}/closed`)
      .send({ closed: true })
      .expect(409);
  });

  it('작성 중인 캠페인을 지워도 올린 페이지는 남는다', async () => {
    const { id } = await create();
    await agent.delete(`/api/campaigns/${id}`).expect(204);
    await agent.get(`/api/campaigns/${id}`).expect(404);
    await agent.delete(`/api/campaigns/${id}`).expect(404);
    await agent.get(`/api/html-files/${htmlFileId}`).expect(200);
  });

  it('삭제하는 중인 캠페인이 있어도 나머지 목록을 보여준다', async () => {
    const [deleting, kept] = [await create(), await create()];
    // 목록을 읽는 사이에 캠페인이 지워지면 폼만 없는 상태로 읽힌다.
    await app
      .get(PrismaService)
      .form.delete({ where: { campaignId: deleting.id } });
    const { body } = await agent.get('/api/campaigns').expect(200);
    expect(body.map(({ id }: { id: string }) => id)).toEqual([kept.id]);
  });

  it('로그인하지 않으면 캠페인과 미리보기를 볼 수 없다', async () => {
    const { id } = await create();
    const server = app.getHttpServer();
    await request(server).get('/api/campaigns').expect(401);
    await request(server).get(`/api/campaigns/${id}/preview`).expect(401);
    await request(server)
      .delete(`/api/campaigns/${id}`)
      .set('Origin', 'http://localhost:3000')
      .expect(401);
  });

  it('형식이 틀린 요청은 400으로 거부한다', async () => {
    const { id } = await create();
    await agent.post('/api/campaigns').send({ name: ' ' }).expect(400);
    await test(id, { tel: '문자열' }).expect(400);
    await agent.get('/api/campaigns/not-uuid').expect(400);
  });
});
