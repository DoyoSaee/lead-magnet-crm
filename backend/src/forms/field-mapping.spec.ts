import { analyzeHtml } from '../html-files/html-analyzer';
import { defaultMapping, findChangedQuestions } from './field-mapping';

describe('defaultMapping', () => {
  it('추가 질문도 저장하고, 늘 체크되는 필수 동의와 숨은 값은 뺀다', () => {
    const { fields } = analyzeHtml(`<form>
      <label>이름 <input name="nm"></label>
      <label>이메일 <input type="email" name="mail"></label>
      <label>좋아하는 음료 <input name="drink"></label>
      <label><input type="checkbox" name="agree" required>개인정보 동의</label>
      <label><input type="checkbox" name="ad">광고 수신 동의 (선택)</label>
      <input type="hidden" name="utm" value="x"><button>신청</button></form>`);
    expect(defaultMapping(fields)).toEqual({
      mapping: [
        { key: 'nm', target: 'NAME' },
        { key: 'mail', target: 'EMAIL' },
        { key: 'drink', target: 'EXTRA' },
        { key: 'ad', target: 'EXTRA' },
      ],
      dedupField: 'EMAIL',
    });
  });

  it('필수 연락처가 없으면, 꼭 적어야 한다고 알려주는 칸으로 같은 사람을 가린다', () => {
    const email = '<label>이메일 <input type="email" name="mail"></label>';
    const phone = '<label>휴대폰 번호 <input type="tel" name="tel"></label>';
    for (const inputs of [email + phone, phone + email]) {
      const { fields, warnings } = analyzeHtml(
        `<form>${inputs}<button>신청</button></form>`,
      );
      expect(defaultMapping(fields).dedupField).toBe('PHONE');
      expect(
        warnings.find(({ code }) => code === 'OPTIONAL_CONTACT')?.message,
      ).toContain('휴대폰 번호');
    }
  });

  it.each([
    ['', 'required', 'EMAIL'],
    ['required', '', 'PHONE'],
    ['required', 'required', 'PHONE'],
    ['', '', 'PHONE'],
  ])(
    '연락처가 "%s", 이메일이 "%s"면 같은 사람을 %s(으)로 가린다',
    (phone, email, expected) => {
      const { fields } = analyzeHtml(`<form>
        <label>휴대폰 번호 <input type="tel" name="tel" ${phone}></label>
        <label>이메일 <input type="email" name="mail" ${email}></label>
        <button>신청</button></form>`);
      expect(defaultMapping(fields).dedupField).toBe(expected);
    },
  );
});

describe('findChangedQuestions', () => {
  it('하나만 고르던 목록이 여러 개를 고르게 바뀌면 알려준다', () => {
    const area = (attribute: string) =>
      analyzeHtml(`<form><label>지역 <select name="area" ${attribute}>
        <option>서울</option><option>부산</option></select></label>
        <button>신청</button></form>`).fields;
    const mapping = [{ key: 'area', target: 'EXTRA' as const }];
    expect(findChangedQuestions(area(''), area(''), mapping)).toEqual([]);
    expect(findChangedQuestions(area(''), area('multiple'), mapping)).toEqual([
      "'지역' 질문의 답하는 방법이 바뀌었어요.",
    ]);
  });
});
