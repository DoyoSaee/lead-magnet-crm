import { readFileSync } from 'node:fs';
import { analyzeHtml } from './html-analyzer';

const sample = (name: string) => readFileSync(`../samples/${name}`, 'utf8');
const codes = (issues: { code: string }[]) => issues.map((i) => i.code);
const PHONE = '<label>연락처 <input type="tel" name="tel" required></label>';
const CONSENT = '<label><input type="checkbox" name="ok">개인정보 동의</label>';
const SUBMIT = '<button>신청</button>';
const form = (body: string) => `<form>${body}</form>`;

describe('analyzeHtml', () => {
  it('입력칸의 이름, 종류, 선택지를 찾고 CRM 항목을 미리 고른다', () => {
    const { fields, errors, warnings } = analyzeHtml(sample('diet-plan.html'));
    expect(errors).toEqual([]);
    expect(warnings).toEqual([]);
    expect(fields.map((f) => [f.key, f.label, f.type, f.suggestion])).toEqual([
      ['user_nm', '성함', 'text', 'NAME'],
      ['tel', '휴대폰 번호', 'tel', 'PHONE'],
      ['goal_weight', '목표 체중(kg)', 'number', null],
      ['exercise', '운동 경험', 'radio', null],
      ['agree', expect.stringContaining('동의합니다'), 'checkbox', null],
    ]);
    expect(fields[3].options).toEqual([
      { value: 'none', label: '없음' },
      { value: 'some', label: '가끔' },
      { value: 'often', label: '자주' },
    ]);
    expect(fields.map((f) => f.required)).toEqual([
      true,
      true,
      false,
      false,
      true,
    ]);
  });

  it.each(['ai-claude.html', 'ai-gpt.html', 'ai-gemini.html'])(
    '요청문으로 AI가 만든 %s을 경고 없이 등록한다',
    (name) => {
      const { title, fields, errors, warnings } = analyzeHtml(sample(name));
      expect(title).toBe('딸기 홈카페 레시피북 무료 나눔');
      expect(errors).toEqual([]);
      expect(warnings).toEqual([]);
      expect(fields.map((f) => f.suggestion)).toEqual([
        'NAME',
        'EMAIL',
        null,
        null,
      ]);
      expect(fields[2].options?.map((o) => o.label)).toEqual([
        '딸기라테',
        '딸기에이드',
        '딸기스무디',
      ]);
    },
  );

  it('라벨과 name이 없어도 등록할 수 있다', () => {
    const { fields, errors } = analyzeHtml(sample('minimal.html'));
    expect(errors).toEqual([]);
    expect(fields.map((f) => [f.key, f.label, f.suggestion])).toEqual([
      ['field_1', '성함', 'NAME'],
      ['field_2', '번호 남겨주세요', 'PHONE'],
    ]);
  });

  it('아무 정보도 없는 입력칸은 순서로 표시한다', () => {
    const { fields } = analyzeHtml(form(`<input><input>${SUBMIT}`));
    expect(fields.map((f) => f.label)).toEqual([
      '1번째 입력칸',
      '2번째 입력칸',
    ]);
  });

  it('만든 키는 이미 있는 name과 겹치지 않는다', () => {
    const { fields } = analyzeHtml(
      form(`<input><input name="field_1">${SUBMIT}`),
    );
    expect(fields.map((f) => f.key)).toEqual(['field_2', 'field_1']);
  });

  it('라벨 태그가 없으면 바로 앞의 글자를 쓴다', () => {
    const { fields } = analyzeHtml(
      form(
        `<div><p>연락처 *</p><input placeholder="010-1234-5678"></div>
         <table><tr><th>주소</th><td><input></td></tr></table>${SUBMIT}`,
      ),
    );
    expect(fields.map((f) => f.label)).toEqual(['연락처', '주소']);
    expect(fields[0].suggestion).toBe('PHONE');
  });

  it('폼 제목을 첫 입력칸의 라벨로 쓰지 않는다', () => {
    const { fields } = analyzeHtml(
      form(`<h2>지금 신청하세요</h2><input>${SUBMIT}`),
    );
    expect(fields[0].label).toBe('1번째 입력칸');
  });

  it('form 속성으로 연결한 바깥의 입력칸과 버튼도 찾는다', () => {
    const { fields, errors } = analyzeHtml(
      `<form id="f">${PHONE}</form><input form="f" name="memo"><button form="f">신청</button><input name="other">`,
    );
    expect(errors).toEqual([]);
    expect(fields.map((f) => f.key)).toEqual(['tel', 'memo']);
  });

  it('회사 이름과 우편번호를 이름과 연락처로 고르지 않는다', () => {
    const { fields } = analyzeHtml(
      form(
        `<label>회사 이름<input></label><label>우편번호<input></label>${SUBMIT}`,
      ),
    );
    expect(fields.map((f) => f.suggestion)).toEqual([null, null]);
  });

  it.each([
    ['NO_FORM', `<div>${PHONE}${SUBMIT}</div>`],
    ['NO_FORM', `<script>"${form(PHONE + SUBMIT)}"</script>`],
    ['MULTIPLE_FORMS', form(PHONE + SUBMIT) + form(PHONE + SUBMIT)],
    ['NO_FIELDS', form(`<input type="hidden" name="a">${SUBMIT}`)],
    ['NO_SUBMIT', form(PHONE)],
    ['NO_SUBMIT', form(`${PHONE}<button type="button">신청</button>`)],
    ['FILE_INPUT', form(`${PHONE}<input type="file">${SUBMIT}`)],
    ['PASSWORD_INPUT', form(`${PHONE}<input type="password">${SUBMIT}`)],
  ])('등록할 수 없으면 %s로 알린다', (code, html) => {
    expect(codes(analyzeHtml(html).errors)).toEqual([code]);
  });

  it.each([
    ['NO_CONTACT', form(`<input name="memo">${CONSENT}${SUBMIT}`)],
    ['NO_CONSENT', form(PHONE + SUBMIT)],
    [
      'EXTERNAL_SCRIPT',
      `<script src="https://code.jquery.com/jquery.js"></script>${form(PHONE + CONSENT + SUBMIT)}`,
    ],
    [
      'BROWSER_STORAGE',
      `<script>localStorage.setItem('a', 1)</script>${form(PHONE + CONSENT + SUBMIT)}`,
    ],
    [
      'UNAVAILABLE_FILE',
      `<img src="./photo.jpg">${form(PHONE + CONSENT + SUBMIT)}`,
    ],
    [
      'OPTIONAL_CONTACT',
      form(PHONE.replace(' required', '') + CONSENT + SUBMIT),
    ],
  ])('등록은 받고 %s로 경고한다', (code, html) => {
    const { errors, warnings } = analyzeHtml(html);
    expect(errors).toEqual([]);
    expect(codes(warnings)).toEqual([code]);
  });

  it('Tailwind CDN과 https 이미지는 경고하지 않는다', () => {
    const { warnings } = analyzeHtml(
      `<script src="https://cdn.tailwindcss.com"></script><img src="https://example.com/a.png">${form(PHONE + CONSENT + SUBMIT)}`,
    );
    expect(warnings).toEqual([]);
  });

  it.each([
    ['2027-01-10', '2027-01-10', []],
    ['2027-02-30', null, ['BAD_PERIOD']],
    ['1월 10일', null, ['BAD_PERIOD']],
    ['2027-W02-3', null, ['BAD_PERIOD']],
    ['2027-01-10T00:00:00Z', null, ['BAD_PERIOD']],
    ['', null, []],
  ])('마감일 표시가 "%s"이면 %s로 읽는다', (content, expected, warned) => {
    const page = `<head><meta name="deadline" content="${content}"></head>${form(PHONE + CONSENT + SUBMIT)}`;
    const { deadline, warnings } = analyzeHtml(page);
    expect(deadline).toBe(expected);
    expect(codes(warnings)).toEqual(warned);
  });

  it.each([
    ['2027-01-05', '2027-01-10', '2027-01-05', '2027-01-10', []],
    ['2027-01-10', '2027-01-10', '2027-01-10', '2027-01-10', []],
    ['2027-01-11', '2027-01-10', null, null, ['BAD_PERIOD']],
    ['곧', '2027-01-10', null, '2027-01-10', ['BAD_PERIOD']],
  ])(
    '모집 기간이 "%s"부터 "%s"까지면 %s, %s로 읽는다',
    (start, end, startDate, deadline, warned) => {
      const page = `<head><meta name="start-date" content="${start}"><meta name="deadline" content="${end}"></head>${form(PHONE + CONSENT + SUBMIT)}`;
      const result = analyzeHtml(page);
      expect(result).toMatchObject({ startDate, deadline });
      expect(codes(result.warnings)).toEqual(warned);
    },
  );
});
