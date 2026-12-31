import type { DedupField } from '../generated/prisma/client';
import { type HtmlField, isRequiredCheck } from '../html-files/html-analyzer';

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

const canBeContact = (field: HtmlField) =>
  !field.options && SINGLE_TEXT_TYPES.includes(field.type);

/** 미리 고른 항목으로 처음 연결을 만든다. 나머지 질문은 추가 항목으로 저장한다. */
export function defaultMapping(fields: HtmlField[]): {
  mapping: FieldMapping[];
  dedupField: DedupField | null;
} {
  const mapping = fields
    .filter((field) => !isRequiredCheck(field))
    .map(({ key, suggestion }): FieldMapping => ({
      key,
      target: suggestion ?? 'EXTRA',
    }));
  // 같은 사람인지 가리는 값은 꼭 받아야 하므로, 페이지가 필수로 받는 연락처를 먼저 쓴다.
  const contacts = (['PHONE', 'EMAIL'] as const).flatMap(
    (target) => fields.find((field) => field.suggestion === target) ?? [],
  );
  const contact = contacts.find((field) => field.required) ?? contacts[0];
  return {
    mapping,
    dedupField: (contact?.suggestion as DedupField | undefined) ?? null,
  };
}

const sameText = (a: string, b: string) =>
  a.replace(/\s/g, '') === b.replace(/\s/g, '');

/** 명단에는 선택지의 글자를 저장하므로 글자만 비교한다. */
const sameOptions = ({ options: a = [] }: HtmlField, b: HtmlField) =>
  a.length === (b.options ?? []).length &&
  a.every(({ label }, i) => sameText(label, b.options![i].label));

/** 공개한 뒤 바꾼 페이지에 이미 받는 질문이 그대로 있는지 확인한다. 바뀐 질문마다 이유를 돌려준다. */
export function findChangedQuestions(
  before: HtmlField[],
  after: HtmlField[],
  mapping: FieldMapping[],
): string[] {
  const saved = new Set(mapping.map(({ key }) => key));
  return before.flatMap((old) => {
    const now = after.find((field) => field.key === old.key);
    // 동의 문구는 받는 정보가 늘면 함께 바뀌므로 체크가 남아 있는지만 본다.
    if (isRequiredCheck(old)) {
      return now && isRequiredCheck(now)
        ? []
        : [`'${old.label}' 체크가 없어졌어요.`];
    }
    if (!saved.has(old.key)) return [];
    if (!now) return [`'${old.label}' 질문이 없어졌어요.`];
    if (!sameText(now.label, old.label)) {
      return [`'${old.label}' 질문이 '${now.label}' 질문으로 바뀌었어요.`];
    }
    if (now.type !== old.type) {
      return [`'${old.label}' 질문의 답하는 방법이 바뀌었어요.`];
    }
    if (now.required !== old.required) {
      return [`'${old.label}' 질문의 필수 여부가 바뀌었어요.`];
    }
    return sameOptions(now, old)
      ? []
      : [`'${old.label}' 질문의 선택지가 바뀌었어요.`];
  });
}

/** 새로 생긴 질문을 연결에 더한다. 이미 받는 질문의 연결은 바꾸지 않는다. */
export function addNewQuestions(
  before: HtmlField[],
  after: HtmlField[],
  mapping: FieldMapping[],
): FieldMapping[] {
  const known = new Set(before.map(({ key }) => key));
  const used = new Set(mapping.map(({ target }) => target));
  const added = defaultMapping(after.filter(({ key }) => !known.has(key)));
  return [
    ...mapping,
    ...added.mapping.map((m): FieldMapping => ({
      ...m,
      target: used.has(m.target) ? 'EXTRA' : m.target,
    })),
  ];
}

/** 연결이 잘못되었으면 이유를, 올바르면 null을 돌려준다. */
export function findMappingProblem(
  fields: HtmlField[],
  mapping: FieldMapping[],
  dedupField: DedupField | null,
): string | null {
  const byKey = new Map(fields.map((field) => [field.key, field]));
  if (new Set(mapping.map((m) => m.key)).size !== mapping.length) {
    return '같은 칸을 두 번 고를 수 없어요.';
  }
  for (const target of ['NAME', 'PHONE', 'EMAIL'] as const) {
    if (mapping.filter((m) => m.target === target).length > 1) {
      return '이름, 연락처, 이메일은 한 칸에만 저장할 수 있어요.';
    }
  }
  for (const { key, target } of mapping) {
    const field = byKey.get(key);
    if (!field) return '신청 페이지에 없는 칸이에요.';
    if (target !== 'EXTRA' && !canBeContact(field)) {
      return `'${field.label}'은(는) 직접 입력하는 칸이 아니라서 이름, 연락처, 이메일로 쓸 수 없어요.`;
    }
  }
  if (dedupField && !mapping.some((m) => m.target === dedupField)) {
    return '같은 사람인지 확인할 항목을 어느 칸에서 받을지 골라 주세요.';
  }
  return null;
}
