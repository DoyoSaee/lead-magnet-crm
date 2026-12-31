import { analyzeHtml } from '../html-files/html-analyzer';
import { defaultMapping, type FieldMapping } from './field-mapping';
import { normalizePhone, parseSubmission } from './submission-parser';

const { fields } = analyzeHtml(`<form>
  <label>성함 <input name="nm" required></label>
  <label>연락처 <input type="tel" name="tel"></label>
  <label>이메일 <input type="email" name="mail"></label>
  <p>관심</p><label><input type="checkbox" name="topic" value="a">A</label><label><input type="checkbox" name="topic" value="b">B</label>
  <input name="memo"><button>신청</button></form>`);
const mapping: FieldMapping[] = [
  { key: 'nm', target: 'NAME' },
  { key: 'tel', target: 'PHONE' },
  { key: 'mail', target: 'EMAIL' },
  { key: 'topic', target: 'EXTRA' },
];
const valid = { nm: [' 김지우 '], tel: ['010-1234-5678'] };

describe('parseSubmission', () => {
  it('연결한 값만 정리해서 돌려준다', () => {
    expect(
      parseSubmission(fields, mapping, 'PHONE', {
        ...valid,
        mail: ['Jiu@Example.com '],
        topic: ['a', 'b'],
        memo: ['저장하지 않는 값'],
      }),
    ).toEqual({
      name: '김지우',
      phone: '01012345678',
      email: 'jiu@example.com',
      dedupKey: '01012345678',
      extra: { topic: ['A', 'B'] },
    });
  });

  it('선택한 값은 화면에 보이던 글자로 저장한다', () => {
    const choice = analyzeHtml(`<form><input type="tel" name="tel">
      <select name="area"><option value="">선택</option><option value="s">서울</option></select>
      <label><input type="checkbox" name="agree">동의</label><button>신청</button></form>`);
    const { extra } = parseSubmission(
      choice.fields,
      [
        { key: 'tel', target: 'PHONE' },
        { key: 'area', target: 'EXTRA' },
        { key: 'agree', target: 'EXTRA' },
      ],
      'PHONE',
      { tel: ['01012345678'], area: ['s'], agree: ['on'] },
    );
    expect(extra).toEqual({ area: '서울', agree: '예' });
  });

  it('중복 확인 기준을 이메일로 고르면 이메일이 필수다', () => {
    expect(() => parseSubmission(fields, mapping, 'EMAIL', valid)).toThrow(
      "'이메일'을(를) 입력해 주세요.",
    );
  });

  it('필수 동의가 선택 동의와 name을 함께 써도 필수 동의를 따로 확인한다', () => {
    const { fields } = analyzeHtml(`<form><input type="tel" name="tel">
      <label><input type="checkbox" name="q" value="p" required>개인정보 동의</label>
      <label><input type="checkbox" name="q" value="m">광고 수신</label><button>신청</button></form>`);
    const { mapping } = defaultMapping(fields);
    const required = fields.find((f) => f.label === '개인정보 동의')!.key;
    const values = { tel: ['01012345678'], q: ['m'] };
    expect(() => parseSubmission(fields, mapping, 'PHONE', values)).toThrow(
      "'개인정보 동의'에 체크해 주세요.",
    );
    expect(
      parseSubmission(fields, mapping, 'PHONE', {
        ...values,
        [required]: ['p'],
      }).phone,
    ).toBe('01012345678');
  });

  it.each([
    ['개인정보 수집에 동의합니다', true],
    ['마케팅 정보 수신 동의 (선택)', false],
  ])('required가 없는 "%s" 칸은 필수로 다룬다: %s', (label, required) => {
    const { fields } = analyzeHtml(`<form><input type="tel" name="tel">
      <label><input type="checkbox" name="check">${label}</label><button>신청</button></form>`);
    const { mapping } = defaultMapping(fields);
    const submit = () =>
      parseSubmission(fields, mapping, 'PHONE', { tel: ['01012345678'] });
    if (required) expect(submit).toThrow(`'${label}'에 체크해 주세요.`);
    else expect(submit().phone).toBe('01012345678');
  });

  it('저장하지 않는 동의라도 체크하지 않으면 거부한다', () => {
    const { fields } = analyzeHtml(`<form><input type="tel" name="tel">
      <label><input type="checkbox" name="agree" required>개인정보 동의</label><button>신청</button></form>`);
    const mapping: FieldMapping[] = [{ key: 'tel', target: 'PHONE' }];
    const tel = ['01012345678'];
    expect(() => parseSubmission(fields, mapping, 'PHONE', { tel })).toThrow(
      "'개인정보 동의'에 체크해 주세요.",
    );
    expect(() =>
      parseSubmission(fields, mapping, 'PHONE', { tel, agree: [''] }),
    ).toThrow("'개인정보 동의'에 체크해 주세요.");
    expect(
      parseSubmission(fields, mapping, 'PHONE', { tel, agree: ['on'] }).extra,
    ).toEqual({});
  });

  it.each([
    [{ tel: ['010-1234-5678'] }, '성함'],
    [{ ...valid, tel: ['없음'] }, '연락처'],
    [{ ...valid, mail: ['not-email'] }, '이메일'],
    [{ ...valid, topic: ['a'.repeat(2001)] }, '너무 길어요'],
  ])('잘못된 입력을 거부한다 %#', (values, message) => {
    expect(() => parseSubmission(fields, mapping, 'PHONE', values)).toThrow(
      message,
    );
  });
});

describe('normalizePhone', () => {
  it.each([
    ['010-1234-5678', '01012345678'],
    ['010 1234 5678', '01012345678'],
    ['+82 10-1234-5678', '01012345678'],
    ['+82 010-1234-5678', '01012345678'],
    ['+1 415-555-0100', '+14155550100'],
    ['02-123-4567', '021234567'],
    ['123', null],
    ['123-1231-2312', null],
    ['010-1234-56789', null],
    ['010-5678-1O34', null],
    ['010.1234.5678', '01012345678'],
    ['전화번호', null],
  ])('%s → %s', (input, expected) => {
    expect(normalizePhone(input)).toBe(expected);
  });
});
