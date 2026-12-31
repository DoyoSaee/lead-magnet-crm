import { renderFormPage } from './form-page';

const render = (html: string) => renderFormPage(html, 'http://localhost:3000');

describe('renderFormPage', () => {
  it('name이 없는 입력칸에 등록할 때와 같은 키를 넣는다', () => {
    const page = render(
      '<form><input placeholder="성함"><button>신청</button></form>',
    );
    expect(page).toContain('<input placeholder="성함" name="field_1">');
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
