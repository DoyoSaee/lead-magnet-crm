import { ValidationPipe } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import cookieParser from 'cookie-parser';
import { SESSION_COOKIE } from './auth/auth.constants';

/** 실제 서버와 테스트가 같은 설정을 쓴다. */
export function setupApp(app: NestExpressApplication) {
  app.setGlobalPrefix('api');
  app.use(cookieParser());
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const config = new DocumentBuilder()
    .setTitle('리드마그넷 CRM API')
    .setDescription(
      [
        '- 자물쇠가 있는 API는 로그인해야 쓸 수 있다. 이 화면에서 **로그인**을 실행하면 쿠키가 저장된다.',
        '- 데이터를 바꾸는 요청은 `Origin` 헤더가 앱 주소와 같아야 한다.',
        '- 오류는 `{ statusCode, message }` 형식으로 보낸다.',
      ].join('\n'),
    )
    .setVersion('1.0')
    .addCookieAuth(SESSION_COOKIE)
    .addTag('인증', '운영자 로그인과 로그아웃')
    .addTag('폼 관리 - HTML', 'AI로 만든 HTML을 등록한다')
    .addTag('폼 관리 - 캠페인', '등록한 HTML로 캠페인과 신청 폼을 만든다')
    .addTag('배포 링크', '신청 폼을 공개하고 채널별 링크를 만든다')
    .addTag('공개 폼 제출', '방문자가 로그인 없이 쓴다')
    .addTag('CRM 명단', '저장된 신청자')
    .addTag('성과 조회', '방문, 방문자, 신청, 전환율')
    .build();
  SwaggerModule.setup(
    'api/docs',
    app,
    () =>
      SwaggerModule.createDocument(app, config, { autoTagControllers: false }),
    // 형식은 API마다 펼쳐 보여주므로 아래 목록은 숨긴다.
    { swaggerOptions: { defaultModelsExpandDepth: -1 } },
  );
}
