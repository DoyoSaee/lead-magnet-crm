import * as cheerio from 'cheerio';
import type { Response } from 'express';
import { ALLOWED_SCRIPTS, collectFields } from '../html-files/html-analyzer';

/** iframe 안의 폼이 부모 페이지에 보내는 메시지 종류 */
const SUBMIT_MESSAGE = 'lead-form:submit';

/** 제출을 가장 먼저 받아 기존 제출 코드를 멈추고, 입력값만 부모 페이지에 넘긴다. */
const collectorScript = (parentOrigin: string) => `
addEventListener('submit', function (event) {
  event.preventDefault();
  event.stopImmediatePropagation();
  var values = {};
  new FormData(event.target).forEach(function (value, key) {
    if (typeof value !== 'string') return;
    (values[key] = values[key] || []).push(value);
  });
  parent.postMessage({ type: '${SUBMIT_MESSAGE}', values: values }, ${JSON.stringify(parentOrigin)});
}, true);
`;

/** 등록한 HTML을 신청을 받을 수 있는 문서로 바꾼다. */
export function renderFormPage(html: string, parentOrigin: string): string {
  const $ = cheerio.load(html);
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
  $('head').prepend(`<script>${collectorScript(parentOrigin)}</script>`);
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
export function sendFormPage(response: Response, html: string) {
  const parentOrigin = process.env.APP_ORIGIN!;
  response
    .set({
      'Content-Type': 'text/html; charset=utf-8',
      'Content-Security-Policy': contentSecurityPolicy(parentOrigin),
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Cache-Control': 'no-store',
    })
    .send(renderFormPage(html, parentOrigin));
}
