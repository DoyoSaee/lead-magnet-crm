import * as cheerio from 'cheerio';
import type { Response } from 'express';
import {
  ALLOWED_SCRIPTS,
  analyzeHtml,
  collectFields,
} from '../html-files/html-analyzer';
import { autofillScript, collectorScript, phoneScript } from './page-scripts';

/** 자동 확인에 쓰는 예시 신청자 */
const SAMPLES = {
  NAME: '홍길동',
  PHONE: '010-1234-5678',
  EMAIL: 'hong@example.com',
};

/** 등록한 HTML을 신청을 받을 수 있는 문서로 바꾼다. */
export function renderFormPage(
  html: string,
  parentOrigin: string,
  autofill = false,
): string {
  const $ = cheerio.load(html);
  const { fields } = analyzeHtml(html);
  const phoneKeys = fields
    .filter((field) => field.suggestion === 'PHONE' || field.type === 'tel')
    .map((field) => field.key);
  const samples = Object.fromEntries(
    fields.flatMap(({ key, suggestion }) =>
      suggestion ? [[key, SAMPLES[suggestion]]] : [],
    ),
  );
  collectFields($, $('form').first());
  $('meta[http-equiv], base').each((_, el) => {
    const name = ($(el).attr('http-equiv') ?? '').toLowerCase();
    if (
      $(el).is('base') ||
      ['content-security-policy', 'refresh'].includes(name)
    ) {
      $(el).remove();
    }
  });
  const scripts = [collectorScript(parentOrigin), phoneScript(phoneKeys)];
  if (autofill) scripts.push(autofillScript(samples));
  $('head').prepend(`<script>${scripts.join('')}</script>`);
  return $.html();
}

const contentSecurityPolicy = (parentOrigin: string) =>
  [
    'sandbox allow-scripts allow-forms',
    "default-src 'none'",
    `script-src 'unsafe-inline' ${ALLOWED_SCRIPTS.join(' ')}`,
    "style-src 'unsafe-inline' https:",
    'img-src https: data:',
    'font-src https: data:',
    'media-src https: data:',
    "connect-src 'none'",
    "form-action 'none'",
    "base-uri 'none'",
    `frame-ancestors ${parentOrigin}`,
  ].join('; ');

/** 주소를 직접 열어도 격리되도록 모든 응답에 제한을 붙여 보낸다. */
export function sendFormPage(
  response: Response,
  html: string,
  autofill = false,
) {
  const parentOrigin = process.env.APP_ORIGIN!;
  response
    .set({
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': contentSecurityPolicy(parentOrigin),
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Cache-Control': 'no-store',
    })
    .send(renderFormPage(html, parentOrigin, autofill));
}
