import { analyzeHtml } from '../html-files/html-analyzer';
import { defaultMapping } from './field-mapping';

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
});
