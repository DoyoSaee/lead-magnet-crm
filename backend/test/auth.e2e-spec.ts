import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { AuthService } from '../src/auth/auth.service';
import { hashPassword } from '../src/auth/password';
import { PrismaService } from '../src/prisma/prisma.service';
import { cookieOf, createApp, CREDENTIALS, ORIGIN } from './helpers';

describe('인증', () => {
  let app: NestExpressApplication;
  let prisma: PrismaService;

  // 로그인 횟수 제한이 다음 테스트에 남지 않게 매번 새로 띄운다.
  beforeEach(async () => {
    app = await createApp();
    prisma = app.get(PrismaService);
    await prisma.session.deleteMany();
  });

  afterEach(() => app.close());

  const login = (body: object = CREDENTIALS, origin = ORIGIN) =>
    request(app.getHttpServer())
      .post('/api/auth/login')
      .set('Origin', origin)
      .send(body);

  it('로그인하면 세션 쿠키로 내 정보를 볼 수 있다', async () => {
    const response = await login().expect(200);
    const cookie = cookieOf(response);
    expect(cookie).toMatch(/HttpOnly/);
    expect(cookie).toMatch(/SameSite=Strict/);
    expect(JSON.stringify(response.body)).not.toContain('password');

    const me = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Cookie', cookie)
      .expect(200);
    expect(me.body).toEqual({
      id: expect.any(String),
      email: CREDENTIALS.email,
    });
  });

  it('DB에는 쿠키의 토큰을 그대로 저장하지 않는다', async () => {
    const cookie = cookieOf(await login().expect(200));
    const token = cookie.split(';')[0].split('=')[1];
    const session = await prisma.session.findFirstOrThrow();
    expect(session.tokenHash).not.toBe(token);
  });

  it('운영자 정보를 바꾸고 다시 켜면 이전 계정과 로그인을 쓸 수 없다', async () => {
    const cookie = cookieOf(await login().expect(200));
    const old = await hashPassword('old-password');
    await prisma.operator.create({
      data: { email: 'old@example.com', passwordHash: old },
    });
    // 비밀번호가 그대로면 다시 켜도 로그인이 유지된다.
    await app.get(AuthService).onApplicationBootstrap();
    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Cookie', cookie)
      .expect(200);
    await login({ email: 'old@example.com', password: 'old-password' }).expect(
      401,
    );

    await prisma.operator.updateMany({ data: { passwordHash: old } });
    await app.get(AuthService).onApplicationBootstrap();
    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Cookie', cookie)
      .expect(401);
    await login().expect(200);
  });

  it('비밀번호나 이메일이 틀리면 같은 응답으로 거부한다', async () => {
    const wrongPassword = await login({ ...CREDENTIALS, password: 'x' });
    const wrongEmail = await login({ ...CREDENTIALS, email: 'no@example.com' });
    expect(wrongPassword.status).toBe(401);
    expect(wrongEmail.status).toBe(401);
    expect(wrongPassword.body).toEqual(wrongEmail.body);
  });

  it('로그인하지 않으면 거부한다', async () => {
    await request(app.getHttpServer()).get('/api/auth/me').expect(401);
    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Cookie', 'session=fake')
      .expect(401);
  });

  it('로그아웃하면 이전 쿠키를 쓸 수 없다', async () => {
    const cookie = cookieOf(await login().expect(200));
    await request(app.getHttpServer())
      .post('/api/auth/logout')
      .set('Origin', ORIGIN)
      .set('Cookie', cookie)
      .expect(204);
    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Cookie', cookie)
      .expect(401);
  });

  it('만료된 세션은 거부한다', async () => {
    const cookie = cookieOf(await login().expect(200));
    await prisma.session.updateMany({ data: { expiresAt: new Date(0) } });
    await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Cookie', cookie)
      .expect(401);
  });

  it('다른 출처나 출처가 없는 변경 요청은 거부한다', async () => {
    await login(CREDENTIALS, 'http://evil.example.com').expect(403);
    await login(CREDENTIALS, 'null').expect(403);
    await request(app.getHttpServer())
      .post('/api/auth/login')
      .send(CREDENTIALS)
      .expect(403);
  });

  it('로그인을 1분에 10번 넘게 시도하면 막는다', async () => {
    for (let i = 0; i < 10; i++) {
      await login({ ...CREDENTIALS, password: 'x' }).expect(401);
    }
    await login().expect(429);
  });

  it('접속 주소 헤더를 꾸며도 로그인 횟수 제한을 피할 수 없다', async () => {
    const attempt = (i: number) =>
      login({ ...CREDENTIALS, password: 'x' }).set(
        'X-Forwarded-For',
        `8.8.8.${i}`,
      );
    for (let i = 0; i < 10; i++) await attempt(i).expect(401);
    await attempt(10).expect(429);
  });
});
