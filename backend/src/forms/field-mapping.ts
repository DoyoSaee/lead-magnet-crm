import type { DedupField } from '../generated/prisma/client';
import type { HtmlField } from '../html-files/html-analyzer';

export const MAPPING_TARGETS = ['NAME', 'PHONE', 'EMAIL', 'EXTRA'] as const;
export type MappingTarget = (typeof MAPPING_TARGETS)[number];

/** 저장할 입력칸만 담는다. 여기에 없는 입력칸은 저장하지 않는다. */
export interface FieldMapping {
  key: string;
  target: MappingTarget;
}

const SINGLE_TEXT_TYPES = [
  'text',
  'tel',
  'email',
  'number',
  'search',
  'textarea',
];

/** 미리 고른 항목으로 처음 연결을 만든다. */
export function defaultMapping(fields: HtmlField[]): {
  mapping: FieldMapping[];
  dedupField: DedupField | null;
} {
  const mapping = fields.flatMap(({ key, suggestion }) =>
    suggestion ? [{ key, target: suggestion }] : [],
  );
  const has = (target: DedupField) => mapping.some((m) => m.target === target);
  return {
    mapping,
    dedupField: has('PHONE') ? 'PHONE' : has('EMAIL') ? 'EMAIL' : null,
  };
}

/** 연결이 잘못되었으면 이유를, 올바르면 null을 돌려준다. */
export function findMappingProblem(
  fields: HtmlField[],
  mapping: FieldMapping[],
  dedupField: DedupField | null,
): string | null {
  const byKey = new Map(fields.map((field) => [field.key, field]));
  if (new Set(mapping.map((m) => m.key)).size !== mapping.length) {
    return '같은 입력칸을 두 번 연결할 수 없습니다.';
  }
  for (const target of ['NAME', 'PHONE', 'EMAIL'] as const) {
    if (mapping.filter((m) => m.target === target).length > 1) {
      return '이름, 연락처, 이메일은 입력칸 하나에만 연결할 수 있습니다.';
    }
  }
  for (const { key, target } of mapping) {
    const field = byKey.get(key);
    if (!field) return 'HTML에 없는 입력칸입니다.';
    if (
      target !== 'EXTRA' &&
      (field.options || !SINGLE_TEXT_TYPES.includes(field.type))
    ) {
      return `'${field.label}'은(는) 직접 입력하는 칸이 아니라서 이름, 연락처, 이메일로 쓸 수 없습니다.`;
    }
  }
  if (dedupField && !mapping.some((m) => m.target === dedupField)) {
    return '중복 확인 기준으로 고른 항목을 입력칸에 연결해 주세요.';
  }
  return null;
}
