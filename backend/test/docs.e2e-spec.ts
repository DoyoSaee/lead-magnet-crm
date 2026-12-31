import type { OpenAPIObject } from '@nestjs/swagger';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { createApp } from './helpers';

const GROUPS = [
  '인증',
  '폼 관리 - HTML',
  '폼 관리 - 캠페인',
  '배포 링크',
  '공개 폼 제출',
  'CRM 명단',
  '성과 조회',
];

describe('API 문서', () => {
  let app: NestExpressApplication;
  let docs: OpenAPIObject;

  beforeAll(async () => {
    app = await createApp();
    docs = (
      await request(app.getHttpServer()).get('/api/docs-json').expect(200)
    ).body as OpenAPIObject;
  });
  afterAll(() => app.close());

  it('모든 API를 한 묶음에 넣고, 요청과 응답에 빠짐없이 설명을 붙인다', () => {
    expect(docs.tags?.map(({ name }) => name)).toEqual(GROUPS);
    const missing: string[] = [];
    for (const [path, methods] of Object.entries(docs.paths)) {
      for (const method of ['get', 'post', 'put', 'delete'] as const) {
        const api = methods[method];
        if (!api) continue;
        const name = `${method} ${path}`;
        expect(GROUPS).toContain(api.tags?.join());
        if (!api.summary) missing.push(`${name} 제목`);
        for (const [status, response] of Object.entries(api.responses)) {
          if (!(response as { description?: string }).description) {
            missing.push(`${name} ${status}`);
          }
        }
        for (const parameter of api.parameters ?? []) {
          const { name: key, description } = parameter as {
            name: string;
            description?: string;
          };
          if (!description) missing.push(`${name} ${key}`);
        }
        if (method !== 'get' && !api.responses['403']) {
          missing.push(`${name} 403`);
        }
      }
    }
    for (const [name, schema] of Object.entries(
      docs.components?.schemas ?? {},
    )) {
      const { properties = {} } = schema as {
        properties?: Record<string, { description?: string }>;
      };
      for (const [key, { description }] of Object.entries(properties)) {
        if (!description) missing.push(`${name}.${key}`);
      }
    }
    expect(missing).toEqual([]);
  });
});
