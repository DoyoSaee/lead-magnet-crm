import { analyzeHtml } from '../html-files/html-analyzer';
import { renderFormPage } from './form-page';

const render = (html: string) => renderFormPage(html, 'http://localhost:3000');

describe('renderFormPage', () => {
  it('name이 없는 입력칸에 등록할 때와 같은 키를 넣는다', () => {
    const page = render(
      '<form><input placeholder="성함"><button>신청</button></form>',
    );
    expect(page).toContain('<input placeholder="성함" name="field_1">');
  });

  it('값이 없는 선택지는 보이는 글자로 구분하고 등록한 내용과 맞춘다', () => {
    const html =
      '<form><label><input type="radio" name="q">가</label><label><input type="radio" name="q">나</label><button>신청</button></form>';
    expect(render(html)).toMatch(/value="가".*value="나"/);
    expect(analyzeHtml(html).fields[0].options).toEqual([
      { value: '가', label: '가' },
      { value: '나', label: '나' },
    ]);
  });

  it('드롭다운의 겹치는 값도 구분하고 안내 문구는 그대로 둔다', () => {
    const html =
      '<form><select name="s"><option value="">골라 주세요</option><option value="x">가</option><option value="x">나</option></select><button>신청</button></form>';
    expect(render(html)).toMatch(
      /value="">골라 주세요.*value="가">가.*value="나">나/,
    );
    expect(analyzeHtml(html).fields[0].options).toEqual([
      { value: '가', label: '가' },
      { value: '나', label: '나' },
    ]);
  });

  it('빈 값인 체크박스도 체크한 것을 알 수 있게 한다', () => {
    const page = render(
      '<form><input type="checkbox" name="agree" value="" required><button>신청</button></form>',
    );
    expect(page).toContain('value="on"');
  });

  it('숨은 칸이 보이는 칸과 name이 같으면 보내지 않게 한다', () => {
    const page = render(
      '<form><input type="hidden" name="p" value="01000000000"><input type="hidden" name="ref" value="a"><input type="tel" name="p"><button>신청</button></form>',
    );
    expect(page).toContain('<input type="hidden" value="01000000000">');
    expect(page).toContain('<input type="hidden" name="ref" value="a">');
  });

  it('수집 스크립트를 다른 모든 스크립트보다 먼저 넣는다', () => {
    const page = render(
      '<html><head><script>original()</script></head><body><form></form></body></html>',
    );
    expect(page.indexOf('lead-form:submit')).toBeGreaterThan(0);
    expect(page.indexOf('lead-form:submit')).toBeLessThan(
      page.indexOf('original()'),
    );
  });

  it('휴대폰 번호 칸에만 하이픈을 넣는 코드를 연결한다', () => {
    const page = render(
      '<form><input name="nm" placeholder="성함"><input type="tel" name="hp"><button>신청</button></form>',
    );
    expect(page).toContain('var keys = ["hp"]');
  });

  it('스스로 신청하는 코드는 자동 확인할 때만 넣는다', () => {
    const html =
      '<form><input name="nm" placeholder="성함"><input type="tel" name="hp"><button>신청</button></form>';
    expect(render(html)).not.toContain('홍길동');
    expect(renderFormPage(html, 'http://localhost:3000', true)).toContain(
      '{"nm":"홍길동","hp":"010-1234-5678"}',
    );
  });

  it('수집을 막거나 페이지를 옮기는 태그를 없앤다', () => {
    const page = render(`<head>
      <meta http-equiv="Content-Security-Policy" content="script-src 'none'">
      <meta http-equiv="refresh" content="0;url=https://example.com">
      <base href="https://example.com"><meta charset="utf-8"></head><form></form>`);
    expect(page).not.toMatch(/http-equiv|<base/);
    expect(page).toContain('charset="utf-8"');
  });
});
