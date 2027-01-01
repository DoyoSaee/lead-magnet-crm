import type { NestExpressApplication } from '@nestjs/platform-express';
import { randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import {
  cookieOf,
  createApp,
  loginAgent,
  ORIGIN,
  pageIdOf,
  publishCampaign,
  resetData,
  visitForm,
} from './helpers';

const VALUES = { user_nm: ['김지우'], tel: ['010-1234-5678'], agree: ['yes'] };

describe('공개 신청', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;
  let agent: Awaited<ReturnType<typeof loginAgent>>;
  let id: string;
  let slugs: Record<string, string>;
  let pageId: string;

  beforeAll(async () => {
    app = await createApp();
    prisma = app.get(PrismaService);
    agent = await loginAgent(app);
  });
  beforeEach(async () => {
    await resetData(app);
    ({ id, slugs } = await publishCampaign(agent));
    pageId = await pageIdOf(app, slugs.X);
  });
  afterAll(() => app.close());

  const post = (path: string, body: object, cookie = '') =>
    request(app.getHttpServer())
      .post(`/api/public/forms/${path}`)
      .set('Origin', ORIGIN)
      .set('Cookie', cookie)
      .send(body);

  const visit = (slug: string, cookie?: string) => visitForm(app, slug, cookie);

  const submit = (
    slug: string,
    { visitId, cookie }: { visitId: string; cookie: string },
    values: object = VALUES,
  ) => post(`${slug}/submissions`, { visitId, values }, cookie);

  it('로그인 없이 방문하고 신청하면 채널과 함께 명단에 저장한다', async () => {
    const visitor = await visit(slugs.YOUTUBE);
    await submit(slugs.YOUTUBE, visitor).expect(204);

    const saved = await prisma.submission.findMany({
      include: { visit: { include: { channelLink: true } } },
    });
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({
      name: '김지우',
      phone: '01012345678',
      dedupKey: '01012345678',
      visit: { channelLink: { channel: 'YOUTUBE' } },
    });
  });

  it('캠페인을 지우면 링크가 닫히고 그 캠페인의 방문과 명단만 사라진다', async () => {
    const other = await publishCampaign(agent);
    await submit(slugs.X, await visit(slugs.X)).expect(204);
    await submit(other.slugs.X, await visit(other.slugs.X)).expect(204);
    await agent.delete(`/api/campaigns/${id}`).expect(204);

    await request(app.getHttpServer())
      .get(`/api/public/forms/${slugs.X}`)
      .expect(404);
    expect(await prisma.visit.count()).toBe(1);
    const left = await prisma.submission.findMany();
    expect(left.map((s) => s.campaignId)).toEqual([other.id]);
  });

  /** 방문 ID를 정해서 X 링크를 연다. */
  const revisit = (visitId: string, cookie?: string, page = pageId) =>
    post(`${slugs.X}/visits`, { visitId, pageId: page }, cookie);

  it('모집을 끝내면 새 방문과 신청만 막고 명단은 남기며, 다시 받을 수 있다', async () => {
    const early = await visit(slugs.X);
    await submit(slugs.X, early).expect(204);
    const open = await visit(slugs.X);
    const setClosed = (closed: unknown) =>
      agent.put(`/api/campaigns/${id}/closed`).send({ closed });
    const other = { ...VALUES, tel: ['010-9999-8888'] };

    const { body } = await setClosed(true).expect(200);
    expect(body.closedAt).toEqual(expect.any(String));
    await submit(slugs.X, open, other).expect(410);
    await revisit(randomUUID()).expect(410);
    const info = await request(app.getHttpServer())
      .get(`/api/public/forms/${slugs.X}`)
      .expect(200);
    expect(info.body.closed).toBe(true);
    expect(await prisma.submission.count()).toBe(1);
    expect(await prisma.visit.count()).toBe(2);

    await setClosed(false).expect(200);
    await submit(slugs.X, open, other).expect(204);
    await setClosed('yes').expect(400);
  });

  it('마감일까지 신청을 받고, 지나면 스스로 멈추며, 다시 받으면 지난 마감일을 지운다', async () => {
    const open = await visit(slugs.X);
    /** 한국 날짜로 오늘에서 며칠 뒤를 마감일로 정한다. */
    const setDeadline = (days: number) =>
      prisma.form.updateMany({
        where: { campaignId: id },
        data: {
          deadline: new Date(
            new Date(Date.now() + 9 * 3_600_000 + days * 86_400_000)
              .toISOString()
              .slice(0, 10),
          ),
        },
      });
    const isClosed = async () =>
      (await request(app.getHttpServer()).get(`/api/public/forms/${slugs.X}`))
        .body.closed as boolean;

    await setDeadline(0);
    expect(await isClosed()).toBe(false);
    await submit(slugs.X, open).expect(204);

    await setDeadline(-1);
    expect(await isClosed()).toBe(true);
    await submit(slugs.X, open, { ...VALUES, tel: ['01099998888'] }).expect(
      410,
    );
    await revisit(randomUUID()).expect(410);

    const { body } = await agent
      .put(`/api/campaigns/${id}/closed`)
      .send({ closed: false })
      .expect(200);
    expect(body).toMatchObject({ deadline: null, closed: false });
  });

  it('시작일 전에는 방문과 신청을 받지 않고, 시작일부터 받는다', async () => {
    const open = await visit(slugs.X);
    /** 한국 날짜로 오늘에서 며칠 뒤를 시작일로 정한다. */
    const setStart = (days: number) =>
      prisma.form.updateMany({
        where: { campaignId: id },
        data: {
          startDate: new Date(
            new Date(Date.now() + 9 * 3_600_000 + days * 86_400_000)
              .toISOString()
              .slice(0, 10),
          ),
        },
      });
    const info = async () =>
      (await request(app.getHttpServer()).get(`/api/public/forms/${slugs.X}`))
        .body as { opensOn: string | null; closed: boolean };

    await setStart(1);
    expect(await info()).toMatchObject({
      opensOn: expect.any(String),
      closed: false,
    });
    await revisit(randomUUID()).expect(403);
    await submit(slugs.X, open).expect(403);
    expect(await prisma.visit.count()).toBe(1);
    expect(await prisma.submission.count()).toBe(0);

    await setStart(0);
    expect(await info()).toMatchObject({ opensOn: null, closed: false });
    await submit(slugs.X, open).expect(204);
  });

  it('직접 끝냈다가 다시 받아도 정해 둔 마감일은 남는다', async () => {
    const send = (path: string, body: object) =>
      agent.put(`/api/campaigns/${id}${path}`).send(body).expect(200);
    const basics = { name: '1월 식단표', htmlFileId: pageId };
    await send('', { ...basics, deadline: '2099-01-10' });
    await send('/closed', { closed: true });
    // 마감일을 고친다고 직접 끝낸 모집이 다시 열리지는 않는다.
    const edited = await send('', { ...basics, deadline: '2099-01-12' });
    expect(edited.body.closed).toBe(true);
    const { body } = await send('/closed', { closed: false });
    expect(body).toMatchObject({ deadline: '2099-01-12', closed: false });
  });

  describe('공개한 페이지 수정', () => {
    const original = readFileSync('../samples/diet-plan.html', 'utf8');
    const BIRTH =
      '<label>생년월일 <input type="date" name="birth" required></label>';
    const withBirth = original.replace('<button', `${BIRTH}<button`);
    const upload = async (html: string) =>
      (
        await agent
          .post('/api/html-files')
          .attach('file', Buffer.from(html), 'form.html')
          .expect(201)
      ).body.id as string;
    const change = (htmlFileId: string, values: object, basics = {}) =>
      agent
        .put(`/api/campaigns/${id}/page`)
        .send({ name: '1월 식단표', htmlFileId, values, ...basics });
    const tested = { ...VALUES, birth: ['1998-03-02'] };

    it('질문을 추가해도 링크와 명단은 그대로고, 새 답은 명단에 나온다', async () => {
      await submit(slugs.X, await visit(slugs.X)).expect(204);
      const { body } = await change(await upload(withBirth), tested).expect(
        200,
      );
      expect(body.pageChangedAt).toEqual(expect.any(String));
      expect(body.mapping).toContainEqual({ key: 'birth', target: 'EXTRA' });

      const later = { ...tested, tel: ['01099998888'] };
      await submit(slugs.X, await visit(slugs.X), later).expect(204);
      const list = await agent
        .get(`/api/campaigns/${id}/submissions`)
        .expect(200);
      expect(list.body.items.map((item: any) => item.extra)).toEqual([
        [{ label: '생년월일', values: ['1998-03-02'] }],
        [],
      ]);
    });

    it('수정하기 전에 연 사람은 그때 본 질문으로 신청하고, 본 페이지를 기록한다', async () => {
      const early = await visit(slugs.X);
      const before = pageId;
      const after = await upload(withBirth);
      await change(after, tested).expect(200);

      await submit(slugs.X, early).expect(204);
      // 바뀐 페이지를 열면 새 방문이어야 한다. 처음 방문은 그때 본 페이지를 남긴다.
      await revisit(early.visitId, early.cookie, after).expect(409);
      await revisit(early.visitId, early.cookie, before).expect(204);
      await revisit(randomUUID(), early.cookie, before).expect(409);

      // 바뀌기 전 페이지는 그 링크에서 본 사람이 있을 때만 다시 보낸다.
      const page = (slug: string, pageId: string) =>
        request(app.getHttpServer()).get(
          `/api/public/forms/${slug}/page?pageId=${pageId}`,
        );
      const { text } = await page(slugs.X, before).expect(200);
      expect(text).not.toContain('생년월일');
      await page(slugs.YOUTUBE, before).expect(404);
      await page(slugs.X, await upload(original)).expect(404);
      await page(slugs.X, 'x').expect(400);
      const saw = async (visitId: string) =>
        (await prisma.visit.findUniqueOrThrow({ where: { id: visitId } }))
          .htmlFileId;
      expect(await saw(early.visitId)).toBe(before);

      const late = await visit(slugs.X);
      expect(await saw(late.visitId)).toBe(after);
      const { body } = await submit(slugs.X, late, {
        ...VALUES,
        tel: ['01099998888'],
      }).expect(422);
      expect(body.message).toContain('생년월일');
      await agent.delete(`/api/html-files/${before}`).expect(409);
    });

    it.each([
      [
        '뺀',
        original.replace(/<fieldset>[^]*<\/fieldset>/, ''),
        "'운동 경험' 질문이 없어졌어요.",
      ],
      [
        '이름을 바꾼',
        original.replace('운동 경험', '나이대'),
        "'운동 경험' 질문이 '나이대' 질문으로 바뀌었어요.",
      ],
      [
        '답하는 방법을 바꾼',
        original.replaceAll('type="radio"', 'type="checkbox"'),
        "'운동 경험' 질문의 답하는 방법이 바뀌었어요.",
      ],
      [
        '선택지를 바꾼',
        original.replaceAll('가끔', '매년'),
        "'운동 경험' 질문의 선택지가 바뀌었어요.",
      ],
      [
        '필수 여부를 바꾼',
        original.replace('name="user_nm" required', 'name="user_nm"'),
        "'성함' 질문의 필수 여부가 바뀌었어요.",
      ],
      [
        '연락처의 뜻을 바꾼',
        original.replace('휴대폰 번호', '쿠폰 번호'),
        "'휴대폰 번호' 질문이 '쿠폰 번호' 질문으로 바뀌었어요.",
      ],
    ])(
      '이미 받는 질문을 %s 페이지로는 바꾸지 않는다',
      async (_, html, message) => {
        const { body } = await change(await upload(html), VALUES).expect(422);
        expect(body.message).toBe(message);
        expect((await prisma.form.findFirstOrThrow()).pageChangedAt).toBeNull();
      },
    );

    it('필수 체크는 하나라도 없어지면 바꾸지 않는다', async () => {
      const AGE =
        '<label><input type="checkbox" name="age" required> 만 14세 이상</label>';
      const withAge = await upload(
        original.replace('<button', `${AGE}<button`),
      );
      const checked = { ...VALUES, age: ['on'] };
      await change(withAge, checked).expect(200);
      const { body } = await change(pageId, VALUES).expect(422);
      expect(body.message).toBe("'만 14세 이상' 체크가 없어졌어요.");
    });

    it('새 페이지로 신청이 되지 않으면 이름과 마감일도 그대로 둔다', async () => {
      const basics = { name: '새 이름', deadline: '2099-01-10' };
      const next = await upload(withBirth);
      await change(next, VALUES, basics).expect(422);
      await change(randomUUID(), tested, basics).expect(404);
      const campaign = () => agent.get(`/api/campaigns/${id}`).expect(200);
      expect((await campaign()).body).toMatchObject({
        name: '1월 식단표',
        deadline: null,
      });
      await change(next, tested, basics).expect(200);
      expect((await campaign()).body).toMatchObject(basics);
    });
  });

  it('다시 방문하면 방문은 늘고 방문자는 그대로다', async () => {
    const { cookie } = await visit(slugs.INSTAGRAM);
    await visit(slugs.INSTAGRAM, cookie);
    await visit(slugs.YOUTUBE, cookie);
    await visit(slugs.INSTAGRAM);

    const visits = await prisma.visit.findMany();
    expect(visits).toHaveLength(4);
    expect(new Set(visits.map((v) => v.visitorId)).size).toBe(2);
  });

  it('같은 방문을 동시에 두 번 보내도 한 번만 세고 신청할 수 있다', async () => {
    const visitId = randomUUID();
    const responses = await Promise.all([
      revisit(visitId).expect(204),
      revisit(visitId).expect(204),
    ]);
    const cookies = responses.map((r) => cookieOf(r).split(';')[0]);
    expect(cookies[0]).toBe(cookies[1]);
    expect(await prisma.visit.count()).toBe(1);
    await submit(slugs.X, { visitId, cookie: cookies[1] }).expect(204);
  });

  it('같은 연락처로 다시 신청하면 처음 신청과 채널을 유지하고 같은 응답을 보낸다', async () => {
    const first = await visit(slugs.INSTAGRAM);
    const second = await visit(slugs.YOUTUBE);
    const a = await submit(slugs.INSTAGRAM, first).expect(204);
    const b = await submit(slugs.YOUTUBE, second, {
      ...VALUES,
      user_nm: ['다른 이름'],
      tel: ['01012345678'],
    }).expect(204);
    expect(b.text).toBe(a.text);

    const saved = await prisma.submission.findMany();
    expect(saved).toHaveLength(1);
    expect(saved[0]).toMatchObject({ name: '김지우', visitId: first.visitId });
  });

  it('같은 연락처를 동시에 신청해도 한 건만 저장한다', async () => {
    const visitors = await Promise.all(
      [1, 2, 3, 4, 5].map(() => visit(slugs.THREADS)),
    );
    await Promise.all(
      visitors.map((v) => submit(slugs.THREADS, v).expect(204)),
    );
    expect(await prisma.submission.count()).toBe(1);
  });

  it('다른 캠페인에는 같은 연락처로 신청할 수 있다', async () => {
    const other = await publishCampaign(agent);
    await submit(slugs.X, await visit(slugs.X)).expect(204);
    await submit(other.slugs.X, await visit(other.slugs.X)).expect(204);
    expect(await prisma.submission.count()).toBe(2);
  });

  it('쿠키가 막힌 방문자도 신청할 수 있다', async () => {
    const { visitId } = await visit(slugs.X);
    await submit(slugs.X, { visitId, cookie: '' }).expect(204);
  });

  it('방문 기록이 없거나 다른 링크, 다른 방문자의 방문이면 거부한다', async () => {
    const mine = await visit(slugs.INSTAGRAM);
    const other = await visit(slugs.INSTAGRAM);
    await submit(slugs.INSTAGRAM, {
      visitId: randomUUID(),
      cookie: mine.cookie,
    }).expect(409);
    await submit(slugs.YOUTUBE, mine).expect(409);
    await submit(slugs.INSTAGRAM, {
      visitId: mine.visitId,
      cookie: other.cookie,
    }).expect(409);
    await post(
      `${slugs.YOUTUBE}/visits`,
      { visitId: mine.visitId, pageId },
      mine.cookie,
    ).expect(409);
    expect(await prisma.submission.count()).toBe(0);
  });

  it('필수 항목이 없거나 연락처가 틀리면 이유를 알려준다', async () => {
    const visitor = await visit(slugs.X);
    const missing = await submit(slugs.X, visitor, { tel: VALUES.tel });
    expect(missing.status).toBe(422);
    expect(missing.body.message).toContain('성함');
    await submit(slugs.X, visitor, { ...VALUES, tel: ['없음'] }).expect(422);
    await submit(slugs.X, visitor, { tel: '문자열' }).expect(400);
    expect(await prisma.submission.count()).toBe(0);
  });

  it('연결하지 않은 입력값은 저장하지 않는다', async () => {
    const visitor = await visit(slugs.X);
    await submit(slugs.X, visitor, {
      ...VALUES,
      goal_weight: ['55'],
      injected: ['x'],
    }).expect(204);
    const saved = await prisma.submission.findFirstOrThrow();
    expect(saved.extra).toEqual({});
  });

  it('한 방문에서 1분에 10번 넘게 신청하면 막는다', async () => {
    const visitor = await visit(slugs.X);
    for (let i = 0; i < 10; i++) {
      await submit(slugs.X, visitor, {}).expect(422);
    }
    await submit(slugs.X, visitor).expect(429);
  });

  it('다른 사이트에서 보낸 신청은 거부한다', async () => {
    const visitor = await visit(slugs.X);
    await submit(slugs.X, visitor)
      .set('Origin', 'https://evil.example.com')
      .expect(403);
    await submit(slugs.X, visitor).set('Origin', 'null').expect(403);
  });

  it('폼 HTML은 격리해서 보내고 방문으로 세지 않는다', async () => {
    const page = await request(app.getHttpServer())
      .get(`/api/public/forms/${slugs.X}/page`)
      .expect(200);
    expect(page.headers['content-security-policy']).toContain(
      'sandbox allow-scripts allow-forms;',
    );
    const info = await request(app.getHttpServer())
      .get(`/api/public/forms/${slugs.X}`)
      .expect(200);
    expect(info.body).toEqual({
      pageId,
      title: '4주 다이어트 식단표 무료 배포',
      closed: false,
      opensOn: null,
    });
    expect(await prisma.visit.count()).toBe(0);
  });

  it('없는 링크는 404로 응답한다', async () => {
    const server = app.getHttpServer();
    await request(server).get('/api/public/forms/none').expect(404);
    await request(server).get('/api/public/forms/none/page').expect(404);
    const visitId = randomUUID();
    await post('none/visits', { visitId, pageId }).expect(404);
    await post('none/submissions', { visitId, values: {} }).expect(404);
  });
});
