/**
 * 등록한 페이지에 넣는 브라우저 코드. 빌드하지 않고 글자 그대로 페이지에 들어간다.
 */

/** iframe 안의 폼이 부모 페이지에 보내는 메시지 종류 */
const SUBMIT_MESSAGE = 'lead-form:submit';

/** 제출을 가장 먼저 받아 기존 제출 코드를 멈추고, 입력값만 부모 페이지에 넘긴다. */
export const collectorScript = (parentOrigin: string) => `
addEventListener('submit', function (event) {
  event.preventDefault();
  event.stopImmediatePropagation();
  var values = Object.create(null);
  new FormData(event.target).forEach(function (value, key) {
    if (typeof value !== 'string') return;
    (values[key] = values[key] || []).push(value);
  });
  parent.postMessage({ type: '${SUBMIT_MESSAGE}', values: values }, ${JSON.stringify(parentOrigin)});
}, true);
// 페이지의 코드가 form.submit()으로 보내도 위에서 받는다.
HTMLFormElement.prototype.submit = function () { this.requestSubmit(); };
`;

/** 휴대폰 번호 칸에 숫자만 적어도 하이픈을 넣고, 틀린 번호는 알아보기 쉽게 알려준다. */
export const phoneScript = (keys: string[]) => `
(function () {
  var keys = ${JSON.stringify(keys).replace(/</g, '\\u003c')};
  var message = '휴대폰 번호를 확인해 주세요. (예: 010-1234-5678)';
  function isPhone(el) {
    return keys.indexOf(el.name) >= 0 && /^(text|tel|search)$/.test(el.type);
  }
  function acceptsHyphen(el) {
    if (el.maxLength > 0 && el.maxLength < 13) return false;
    if (!el.pattern) return true;
    try { return new RegExp('^(?:' + el.pattern + ')$').test('010-1234-5678'); } catch (e) { return false; }
  }
  function format(el, deleting) {
    var digits = el.value.replace(/\\D/g, '');
    // 지역 번호 02와 국가 번호 82는 자릿수가 달라서 건드리지 않는다.
    if (/^(02|82)/.test(digits)) return;
    // 넘친 숫자를 지우면 다른 번호가 되므로 그대로 두고 알려준다.
    if (digits.length > 11) return;
    // 중간을 고치는 동안에는 커서가 튀지 않게 그대로 둔다.
    if (el.selectionStart !== el.value.length) return;
    if (!acceptsHyphen(el)) {
      if (el.value !== digits) el.value = digits;
      return;
    }
    var middle = /^010/.test(digits) || digits.length > 10 ? 7 : 6;
    var parts = [digits.slice(0, 3), digits.slice(3, middle), digits.slice(middle)].filter(Boolean);
    var full = digits.length === 3 || (digits.length === 7 && middle === 7);
    el.value = parts.join('-') + (full && !deleting ? '-' : '');
  }
  addEventListener('input', function (event) {
    var el = event.target;
    if (!isPhone(el)) return;
    el.setCustomValidity('');
    if (/[^\\d\\s()+.\\-‐-―]/.test(el.value)) el.setCustomValidity(message);
    if (!/^[\\d\\s-]+$/.test(el.value)) return;
    format(el, /^delete/.test(event.inputType || ''));
    if (!/^0\\d{8,10}$/.test(el.value.replace(/\\D/g, ''))) el.setCustomValidity(message);
  }, true);
  // 페이지가 정한 형식에 맞지 않을 때도 같은 말로 알려준다. 다시 입력하면 위에서 지운다.
  addEventListener('invalid', function (event) {
    var el = event.target;
    if (!isPhone(el) || !el.value) return;
    el.removeAttribute('title');
    el.setCustomValidity(message);
  }, true);
})();
`;

/** 예시 값을 채우고 신청 버튼을 눌러서 신청이 들어오는지 확인한다. */
export const autofillScript = (samples: Record<string, string>) => `
addEventListener('DOMContentLoaded', function () {
  var samples = ${JSON.stringify(samples).replace(/</g, '\\u003c')};
  var guesses = ['예시 답변', '1', '30', '2000', '2000-01-01', '010-1234-5678', '01012345678', 'hong@example.com', 'https://example.com', 'example'];
  function notify(el) {
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function fill(el, seen) {
    if (el.disabled || el.readOnly || /^(hidden|submit|button|reset|image|fieldset|output|range|color)$/.test(el.type)) return;
    if (el.type === 'radio' || el.type === 'checkbox') {
      if (el.required || !seen[el.name]) el.checked = true;
      seen[el.name] = true;
    } else if (el.tagName === 'SELECT') {
      var option = Array.prototype.find.call(el.options, function (o) { return o.value && !o.disabled; });
      if (option) el.value = option.value;
    } else {
      var today = new Date().toISOString();
      var candidates = [samples[el.name], el.min, today.slice(0, 10), today.slice(0, 16), today.slice(0, 7), '12:00'];
      if (!/^(date|datetime-local|month|week|time)$/.test(el.type)) candidates = [samples[el.name], el.min].concat(guesses);
      candidates.filter(Boolean).some(function (value) {
        el.value = value;
        return el.value && el.validity.valid;
      });
    }
    notify(el);
  }
  // 페이지의 코드가 준비를 마친 뒤에 누른다.
  setTimeout(function () {
    var form = document.forms[0];
    var seen = {};
    Array.prototype.forEach.call(form.elements, function (el) { fill(el, seen); });
    var button = Array.prototype.find.call(form.elements, function (el) { return el.type === 'submit' || el.type === 'image'; });
    // 방문자에게 보이지 않는 버튼은 누르지 않는다. 다음 단계로 못 가는 페이지가 통과하지 않게 한다.
    if (button && button.checkVisibility()) button.click();
  }, 300);
});
`;
