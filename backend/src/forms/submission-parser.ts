import { UnprocessableEntityException } from '@nestjs/common';
import { isEmail } from 'class-validator';
import type { DedupField } from '../generated/prisma/client';
import { type HtmlField, isRequiredCheck } from '../html-files/html-analyzer';
import type { FieldMapping } from './field-mapping';

export type SubmittedValues = Record<string, string[]>;

export interface ParsedSubmission {
  name: string | null;
  phone: string | null;
  email: string | null;
  dedupKey: string;
  extra: Record<string, string | string[]>;
}

const MAX_LENGTH = 2000;
const MAX_VALUES = 50;

const reject = (message: string): never => {
  throw new UnprocessableEntityException(message);
};

/**
 * 숫자만 남기고, +82로 시작하면 0으로 시작하는 국내 번호로 바꾼다. 국내 번호는 0으로 시작해야 한다.
 * 글자가 섞였으면 지우지 않고 거부한다. 지우면 다른 사람의 번호가 될 수 있다.
 */
export function normalizePhone(value: string): string | null {
  if (/[^\d\s()+.\-‐-―]/.test(value)) return null;
  const digits = value.replace(/[^\d+]/g, '').replace(/^\+820?/, '0');
  return /^(0\d{8,10}|\+\d{8,15})$/.test(digits) ? digits : null;
}

/** 명단에서 알아볼 수 있게 HTML의 내부 값을 화면에 보이던 글자로 바꾼다. */
function displayValue(field: HtmlField, value: string): string {
  if (field.options) {
    return field.options.find((o) => o.value === value)?.label ?? value;
  }
  return field.type === 'checkbox' ? '예' : value;
}

/** 연결한 입력칸만 골라 검증하고 CRM 항목으로 바꾼다. */
export function parseSubmission(
  fields: HtmlField[],
  mapping: FieldMapping[],
  dedupField: DedupField,
  values: SubmittedValues,
): ParsedSubmission {
  const byKey = new Map(fields.map((field) => [field.key, field]));
  const result = {
    name: null as string | null,
    phone: null as string | null,
    email: null as string | null,
    extra: {} as Record<string, string | string[]>,
  };

  for (const { key, target } of mapping) {
    const field = byKey.get(key)!;
    const sent = Object.hasOwn(values, key) ? values[key] : [];
    const list = sent.map((v) => v.trim()).filter(Boolean);
    if (list.length > MAX_VALUES || list.some((v) => v.length > MAX_LENGTH)) {
      reject(`'${field.label}'에 입력한 내용이 너무 길어요.`);
    }
    if (!list.length) {
      if (field.required || target === dedupField) {
        reject(`'${field.label}'을(를) 입력해 주세요.`);
      }
      continue;
    }

    const [first] = list;
    if (target === 'EXTRA') {
      const shown = list.map((value) => displayValue(field, value));
      result.extra[key] = shown.length > 1 ? shown : shown[0];
    } else if (target === 'NAME') {
      result.name = first;
    } else if (target === 'PHONE') {
      result.phone =
        normalizePhone(first) ?? reject('연락처를 올바르게 입력해 주세요.');
    } else {
      const email = first.toLowerCase();
      result.email = isEmail(email)
        ? email
        : reject('이메일을 올바르게 입력해 주세요.');
    }
  }

  // 등록한 페이지의 자체 검사는 실행되지 않아서, 저장하지 않는 동의도 여기서 확인한다.
  for (const field of fields.filter(isRequiredCheck)) {
    const sent = Object.hasOwn(values, field.key) ? values[field.key] : [];
    if (!sent.some((value) => value.trim())) {
      reject(`'${field.label}'에 체크해 주세요.`);
    }
  }

  const dedupKey = dedupField === 'PHONE' ? result.phone : result.email;
  return {
    ...result,
    dedupKey: dedupKey ?? reject('연락처나 이메일을 입력해 주세요.'),
  };
}
