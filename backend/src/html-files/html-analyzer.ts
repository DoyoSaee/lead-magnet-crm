import * as cheerio from 'cheerio';
import { isDay } from '../forms/deadline';

export type CrmTarget = 'NAME' | 'PHONE' | 'EMAIL';

/** 고르는 입력칸의 선택지. 명단에는 화면에 보이는 label을 저장한다. */
export interface FieldOption {
  value: string;
  label: string;
}

export interface HtmlField {
  /** 신청 데이터의 키. 공개 HTML의 name과 같다. */
  key: string;
  label: string;
  type: string;
  required: boolean;
  options?: FieldOption[];
  suggestion: CrmTarget | null;
}

/** 체크해야만 신청할 수 있는 동의 칸. 신청한 사람은 모두 체크해서 저장할 내용이 없다. */
export const isRequiredCheck = (field: HtmlField) =>
  field.type === 'checkbox' && field.required && !field.options;

/** 같은 사람인지 가릴 연락처. 꼭 받아야 하므로 필수인 칸을 먼저, 그다음 전화번호를 먼저 고른다. */
export function mainContact(fields: HtmlField[]): HtmlField | undefined {
  const contacts = (['PHONE', 'EMAIL'] as const).flatMap(
    (target) => fields.find((field) => field.suggestion === target) ?? [],
  );
  return contacts.find((field) => field.required) ?? contacts[0];
}

export interface HtmlIssue {
  code: string;
  message: string;
  /** AI에 붙여 넣을 수정 요청 한 줄 */
  fix: string;
}

export interface HtmlAnalysis {
  /** <title>의 글자. 없으면 빈 문자열 */
  title: string;
  /** <meta name="start-date">에 적힌 시작일(YYYY-MM-DD) */
  startDate: string | null;
  /** <meta name="deadline">에 적힌 마감일(YYYY-MM-DD) */
  deadline: string | null;
  fields: HtmlField[];
  /** 하나라도 있으면 등록할 수 없다. */
  errors: HtmlIssue[];
  warnings: HtmlIssue[];
}

/** 공개 페이지에서 불러올 수 있는 외부 스크립트 */
export const ALLOWED_SCRIPTS = [
  'https://cdn.tailwindcss.com',
  'https://cdn.jsdelivr.net/npm/@tailwindcss/',
];

type Doc = cheerio.CheerioAPI;
type Element = ReturnType<Doc>[number];
type Selection = ReturnType<Doc>;

const NON_DATA_TYPES = ['hidden', 'submit', 'button', 'reset', 'image'];
const TEXT_TYPES = ['text', 'tel', 'email', 'number', 'search'];

const clean = (text: string) =>
  text
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/\s*[:*]+$/, '')
    .slice(0, 80);

/** form 안에 있거나 form 속성으로 연결된 요소 */
function controlsOf($: Doc, form: Selection, selector: string): Selection {
  const id = form.attr('id');
  return $(selector).filter((_, el) => {
    const owner = $(el).attr('form');
    return owner === undefined
      ? $(el).closest('form').is(form)
      : id !== undefined && owner === id;
  });
}

function typeOf($: Doc, el: Element): string {
  const tag = $(el).prop('tagName')?.toLowerCase();
  if (tag !== 'input') return tag ?? '';
  return ($(el).attr('type') ?? 'text').toLowerCase();
}

function textWithoutControls(node: Selection): string {
  const copy = node.clone();
  copy.find('input, select, textarea, button, script, style').remove();
  return clean(copy.text());
}

/** label이 없을 때 바로 앞에 적힌 글자를 찾는다. */
function nearbyText($: Doc, node: Selection): string {
  const candidates = [node.prev()];
  const parent = node.parent();
  if (
    !parent.is('form, body') &&
    parent.find('input, select, textarea').length === 1
  ) {
    candidates.push(parent, parent.prev());
  }
  for (const candidate of candidates) {
    if (!candidate.length || candidate.is('h1, h2, h3')) continue;
    if (candidate !== parent && candidate.find('input').length) continue;
    const text = textWithoutControls(candidate);
    if (text && text.length <= 40) return text;
  }
  return '';
}

function ownLabel($: Doc, el: Element): string {
  const id = $(el).attr('id');
  const linked = id
    ? $('label').filter((_, label) => $(label).attr('for') === id)
    : $([]);
  return (
    textWithoutControls(linked.first() as Selection) ||
    textWithoutControls($(el).closest('label')) ||
    clean($(el).attr('aria-label') ?? '')
  );
}

function labelOf($: Doc, elements: Element[]): string {
  const first = $(elements[0]);
  const type = typeOf($, elements[0]);
  const isGroup = type === 'radio' || elements.length > 1;

  if (isGroup) {
    const legend = clean(first.closest('fieldset').find('legend').text());
    const wrapper = first.closest('label');
    return legend || nearbyText($, wrapper.length ? wrapper : first);
  }

  const label = ownLabel($, elements[0]);
  if (label) return label;
  const placeholder = clean(first.attr('placeholder') ?? '');
  // "010-1234-5678" 같은 예시는 라벨로 쓰기 어렵다.
  const isExample = /[@\d]/.test(placeholder);
  return isExample
    ? nearbyText($, first) || placeholder
    : placeholder || nearbyText($, first);
}

function suggest($: Doc, el: Element, label: string): CrmTarget | null {
  const type = typeOf($, el);
  if (!TEXT_TYPES.includes(type)) return null;
  const hint = [
    label,
    ...['name', 'id', 'placeholder', 'autocomplete'].map((a) => $(el).attr(a)),
  ].join(' ');
  if (type === 'email' || /e-?mail|이메일|메일/i.test(hint)) return 'EMAIL';
  if (
    type === 'tel' ||
    /phone|mobile|(^|[^a-z])tel([^a-z]|$)|휴대폰|핸드폰|연락처|전화/i.test(
      hint,
    ) ||
    (/번호/.test(hint) && !/주민|우편|계좌|사업자|차량|주문/.test(hint))
  ) {
    return 'PHONE';
  }
  if (
    !/회사|업체|상호|기업|company/i.test(hint) &&
    /이름|성함|성명|(^|[^a-z])(user|full|your|customer)?[_-]?(name|nm)([^a-z]|$)/i.test(
      hint,
    )
  ) {
    return 'NAME';
  }
  return null;
}

/** 드롭다운의 선택지. "골라 주세요"처럼 값이 빈 안내는 뺀다. */
const optionsOf = ($: Doc, select: Element): Element[] =>
  $(select)
    .find('option')
    .toArray()
    .filter((o) => $(o).attr('value') !== '');

/** 값이 없거나 겹치는 선택지는 화면에 보이는 글자를 값으로 써서 무엇을 골랐는지 구분한다. */
function fixChoiceValues($: Doc, elements: Element[], labels: string[]) {
  const values = elements.map(
    (el) => $(el).attr('value') ?? clean($(el).text()),
  );
  if (new Set(values).size === values.length) return;
  const usable =
    labels.every(Boolean) && new Set(labels).size === labels.length;
  elements.forEach((el, i) =>
    $(el).attr('value', usable ? labels[i] : `${i + 1}번째 선택지`),
  );
}

const CONSENT = /동의|개인정보|약관|agree|consent|privacy|terms/i;
const OPTIONAL_CONSENT =
  /선택|광고|마케팅|홍보|수신|소식|marketing|promo|newsletter|subscribe/i;

/**
 * 동의 칸에 required가 없으면 넣는다. 동의를 페이지의 JavaScript로만 확인하는 HTML은
 * 그 코드가 실행되지 않아 동의 없이 신청될 수 있다.
 */
function requireConsent($: Doc, el: Element) {
  if (typeOf($, el) !== 'checkbox') return;
  const text = [
    ownLabel($, el) || nearbyText($, $(el)),
    $(el).attr('name'),
    $(el).attr('id'),
  ].join(' ');
  if (/필수/.test(text) || (CONSENT.test(text) && !OPTIONAL_CONSENT.test(text)))
    $(el).attr('required', '');
}

/**
 * 입력칸을 키별로 묶는다. name이 없으면 만들어 문서에도 넣는다.
 * 같은 문서에는 항상 같은 키를 만든다.
 */
export function collectFields($: Doc, form: Selection): Map<string, Element[]> {
  const groups = new Map<string, Element[]>();
  const controls = controlsOf($, form, 'input, select, textarea')
    .toArray()
    .filter((el) => !NON_DATA_TYPES.includes(typeOf($, el)));
  const used = new Set($('[name]').map((_, el) => $(el).attr('name')));
  const radioKeys = new Map<Element, string>();
  let count = 0;
  const nextKey = () => {
    do count++;
    while (used.has(`field_${count}`));
    return `field_${count}`;
  };

  controls.forEach((el) => requireConsent($, el));
  const nameOf = (el: Element) => $(el).attr('name')?.trim();
  // 필수 체크박스가 다른 칸과 name을 함께 쓰면 무엇에 동의했는지 알 수 없어 따로 떼어 낸다.
  const needsOwnKey = new Set(
    controls.filter(
      (el) =>
        typeOf($, el) === 'checkbox' &&
        $(el).attr('required') !== undefined &&
        controls.filter((other) => nameOf(other) === nameOf(el)).length > 1,
    ),
  );

  for (const el of controls) {
    let key = needsOwnKey.has(el) ? undefined : nameOf(el);
    if (!key) {
      if (typeOf($, el) === 'radio') {
        // name이 없는 라디오 버튼은 같은 fieldset이나 form에 있으면 한 질문으로 본다.
        const scope = $(el).closest('fieldset, form')[0] ?? form[0];
        key = radioKeys.get(scope) ?? nextKey();
        radioKeys.set(scope, key);
      } else {
        key = nextKey();
      }
    }
    $(el).attr('name', key);
    groups.set(key, [...(groups.get(key) ?? []), el]);
  }
  for (const elements of groups.values()) {
    const [first] = elements;
    const type = typeOf($, first);
    if (type === 'select') {
      const options = optionsOf($, first);
      fixChoiceValues(
        $,
        options,
        options.map((o) => clean($(o).text())),
      );
    } else if (['radio', 'checkbox'].includes(type)) {
      // 빈 값은 고르지 않은 것과 구분되지 않는다.
      elements
        .filter((el) => !$(el).attr('value')?.trim())
        .forEach((el) => $(el).attr('value', 'on'));
      fixChoiceValues(
        $,
        elements,
        elements.map((el) => ownLabel($, el)),
      );
    }
  }
  // 숨은 칸이 보이는 칸과 name이 같으면 숨은 값이 대신 저장될 수 있다.
  controlsOf($, form, 'input[type="hidden" i]').each((_, el) => {
    if (groups.has($(el).attr('name')?.trim() ?? '')) $(el).removeAttr('name');
  });
  return groups;
}

function toFields($: Doc, form: Selection): HtmlField[] {
  const suggested = new Set<CrmTarget>();
  return [...collectFields($, form)].map(([key, elements], index) => {
    const [first] = elements;
    const type = typeOf($, first);
    const label = labelOf($, elements) || `${index + 1}번째 입력칸`;

    let suggestion = elements.length === 1 ? suggest($, first, label) : null;
    if (suggestion && suggested.has(suggestion)) suggestion = null;
    if (suggestion) suggested.add(suggestion);

    let options: FieldOption[] | undefined;
    if (type === 'select') {
      options = optionsOf($, first).map((o) => {
        const label = clean($(o).text());
        return { value: $(o).attr('value') ?? label, label };
      });
    } else if (type === 'radio' || elements.length > 1) {
      options = elements.map((el) => {
        const value = $(el).attr('value') ?? 'on';
        return { value, label: ownLabel($, el) || clean(value) };
      });
    }

    return {
      key,
      label,
      // 브라우저가 부르는 이름처럼, 여러 개를 고르는 목록을 구분한다.
      type:
        type === 'select' && $(first).attr('multiple') !== undefined
          ? 'select-multiple'
          : type,
      required: elements.some((el) => $(el).attr('required') !== undefined),
      ...(options && { options }),
      suggestion,
    };
  });
}

function findErrors($: Doc, forms: Selection): HtmlIssue[] {
  if (forms.length === 0) {
    return [
      {
        code: 'NO_FORM',
        message: '입력칸과 신청 버튼을 묶은 신청서가 없어요.',
        fix: '입력칸과 신청 버튼을 하나의 <form> 태그 안에 넣어줘.',
      },
    ];
  }
  if (forms.length > 1) {
    return [
      {
        code: 'MULTIPLE_FORMS',
        message: `신청서가 ${forms.length}개 있어요. 하나만 있어야 해요.`,
        fix: '<form>은 신청 폼 하나만 남기고 나머지는 없애줘.',
      },
    ];
  }

  const errors: HtmlIssue[] = [];
  const form = forms.first() as Selection;
  const types = controlsOf($, form, 'input, select, textarea')
    .toArray()
    .map((el) => typeOf($, el));

  if (types.every((type) => NON_DATA_TYPES.includes(type))) {
    errors.push({
      code: 'NO_FIELDS',
      message: '신청서 안에 입력칸이 없어요.',
      fix: '<form> 안에 이름, 연락처 같은 입력칸을 HTML 태그로 직접 넣어줘. JavaScript로 만들지 마.',
    });
  }
  const hasSubmit =
    types.some((type) => type === 'submit' || type === 'image') ||
    controlsOf($, form, 'button')
      .toArray()
      .some((b) => ($(b).attr('type') ?? 'submit').toLowerCase() === 'submit');
  if (!hasSubmit) {
    errors.push({
      code: 'NO_SUBMIT',
      message: '신청 버튼이 없어요.',
      fix: '<form> 안에 <button type="submit">으로 신청 버튼을 만들어줘.',
    });
  }
  if (types.includes('file')) {
    errors.push({
      code: 'FILE_INPUT',
      message: '파일 첨부 칸은 쓸 수 없어요.',
      fix: '파일 첨부 입력칸을 없애줘.',
    });
  }
  if (types.includes('password')) {
    errors.push({
      code: 'PASSWORD_INPUT',
      message: '비밀번호 칸은 쓸 수 없어요.',
      fix: '비밀번호 입력칸을 없애줘.',
    });
  }
  return errors;
}

function findWarnings($: Doc, fields: HtmlField[]): HtmlIssue[] {
  const warnings: HtmlIssue[] = [];

  const contact = mainContact(fields);
  if (!contact) {
    warnings.push({
      code: 'NO_CONTACT',
      message:
        '연락처나 이메일로 보이는 입력칸이 없어요. 둘 중 하나는 있어야 배포할 수 있어요.',
      fix: '휴대폰 번호 입력칸을 필수로 추가해줘.',
    });
  } else if (!contact.required) {
    warnings.push({
      code: 'OPTIONAL_CONTACT',
      message: `'${contact.label}'을(를) 꼭 적으라는 표시가 없어요. 적지 않으면 신청할 수 없어요.`,
      fix: `"${contact.label}" 입력칸에 required를 넣고, 선택이라고 적은 글이 있으면 지워줘.`,
    });
  }

  if (periodOf($).bad) {
    warnings.push({
      code: 'BAD_PERIOD',
      message:
        '페이지에 적힌 모집 기간을 읽지 못했어요. 시작일과 마감일을 직접 정해 주세요.',
      fix: '<head>의 <meta name="start-date">에 모집 시작일을, <meta name="deadline">에 마감일을 2027-01-10 같은 모양으로 적어줘. 마감일이 시작일보다 빠르면 안 돼.',
    });
  }

  const hasConsent = fields.some(
    (f) =>
      f.type === 'checkbox' &&
      /동의|개인정보|agree|consent|privacy/i.test(
        [f.key, f.label, ...(f.options ?? []).map((o) => o.label)].join(' '),
      ),
  );
  if (!hasConsent) {
    warnings.push({
      code: 'NO_CONSENT',
      message: '개인정보 수집에 동의하는 칸이 보이지 않아요.',
      fix: '신청 버튼 위에 개인정보 수집·이용 동의 문구와 필수 체크박스를 넣어줘.',
    });
  }

  const scripts = $('script[src]')
    .toArray()
    .map((el) => $(el).attr('src') ?? '');
  const blocked = scripts.filter(
    (src) =>
      /^(https?:)?\/\//.test(src) &&
      !ALLOWED_SCRIPTS.some((allowed) => src.startsWith(allowed)),
  );
  if (blocked.length) {
    warnings.push({
      code: 'EXTERNAL_SCRIPT',
      message: `일부 기능이 작동하지 않을 수 있어요. 막힌 외부 기능: ${blocked.slice(0, 3).join(', ')}`,
      fix: 'Tailwind CDN이 아닌 외부 스크립트는 쓰지 말고, 필요한 JavaScript는 HTML 안에 직접 적어줘.',
    });
  }

  const inline = $('script:not([src])').text();
  if (/localStorage|sessionStorage|indexedDB|document\.cookie/.test(inline)) {
    warnings.push({
      code: 'BROWSER_STORAGE',
      message:
        '일부 기능이 작동하지 않을 수 있어요. 방문자의 브라우저에 정보를 저장하는 기능은 쓸 수 없어요.',
      fix: 'localStorage, sessionStorage, 쿠키를 쓰지 않게 바꿔줘.',
    });
  }

  const files = [
    ...scripts,
    ...$('img[src], source[src], video[src], audio[src]')
      .toArray()
      .map((el) => $(el).attr('src') ?? ''),
    ...$('link[rel~="stylesheet"][href]')
      .toArray()
      .map((el) => $(el).attr('href') ?? ''),
  ].filter((url) => !/^(https:|data:|\/\/)/i.test(url.trim()));
  if (files.length) {
    warnings.push({
      code: 'UNAVAILABLE_FILE',
      message: `방문자에게 보이지 않는 이미지나 파일이 있어요: ${files.slice(0, 3).join(', ')}`,
      fix: 'CSS와 JavaScript는 HTML 안에 넣고, 이미지는 https:// 주소만 써줘.',
    });
  }
  return warnings;
}

/** head에 표시한 모집 기간. 본문의 "10일까지" 같은 글은 뜻이 분명하지 않아 추측하지 않는다. */
function periodOf($: Doc) {
  const [start, end] = ['start-date', 'deadline'].map(
    (name) => $(`meta[name="${name}"]`).attr('content')?.trim() ?? '',
  );
  // 앞뒤가 바뀌었으면 어느 쪽이 틀렸는지 알 수 없어 둘 다 쓰지 않는다.
  const reversed = isDay(start) && isDay(end) && start > end;
  return {
    startDate: isDay(start) && !reversed ? start : null,
    deadline: isDay(end) && !reversed ? end : null,
    bad: reversed || [start, end].some((day) => day && !isDay(day)),
  };
}

export function analyzeHtml(html: string): HtmlAnalysis {
  const $ = cheerio.load(html);
  const forms = $('form');
  const errors = findErrors($, forms);
  const title = clean($('head > title').first().text());
  const { startDate, deadline } = periodOf($);
  if (errors.length) {
    return { title, startDate, deadline, fields: [], errors, warnings: [] };
  }
  const fields = toFields($, forms.first() as Selection);
  const warnings = findWarnings($, fields);
  return { title, startDate, deadline, fields, errors, warnings };
}
