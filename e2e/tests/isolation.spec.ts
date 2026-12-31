import { expect, type Frame, test } from "@playwright/test";
import { LOGIN_STATE } from "../stack";
import { adminApi, htmlFile, publish } from "./helpers";

// 운영자가 로그인한 브라우저에서 등록한 페이지를 여는, 가장 위험한 상황으로 확인한다.
test.use({ storageState: LOGIN_STATE });

/** 등록한 페이지의 코드가 관리자 정보에 접근해 보고 결과를 화면에 적는다. */
const ATTACK =
  htmlFile(`<form><label>연락처 <input type="tel" name="tel" required></label><button>신청</button></form>
  <pre id="result"></pre>
  <script>
    (async function () {
      var result = {};
      async function attempt(name, action) {
        try { await action(); result[name] = '성공'; } catch (e) { result[name] = '막힘'; }
      }
      await attempt('쿠키', function () { return document.cookie; });
      await attempt('저장소', function () { return localStorage.length; });
      if (parent !== window) await attempt('부모 화면', function () { return parent.document.body; });
      await attempt('관리자 API', function () { return fetch('/api/campaigns', { credentials: 'include' }); });
      await attempt('XHR', function () {
        return new Promise(function (resolve, reject) {
          var xhr = new XMLHttpRequest();
          xhr.open('GET', '/api/campaigns'); xhr.withCredentials = true;
          xhr.onload = resolve; xhr.onerror = reject; xhr.send();
        });
      });
      document.getElementById('result').textContent = JSON.stringify(result);
    })();
  </script>`);

const BLOCKED = {
  쿠키: "막힘",
  저장소: "막힘",
  "관리자 API": "막힘",
  XHR: "막힘",
};

const resultOf = async (frame: Frame) => {
  const result = frame.locator("#result");
  await expect(result).not.toBeEmpty();
  return JSON.parse((await result.textContent())!);
};

test("등록한 HTML은 관리자 쿠키, 화면, API에 접근하지 못한다", async ({ page }) => {
  const { id, urls } = await publish(await adminApi(), {
    file: ATTACK,
    values: { tel: ["01012345678"] },
  });
  const slug = urls.X.split("/").pop();

  await page.goto(urls.X);
  await expect(page.locator("iframe")).toBeVisible();
  await expect.poll(() => page.frames().length).toBe(2);
  expect(await resultOf(page.frames()[1])).toEqual({ ...BLOCKED, "부모 화면": "막힘" });

  // HTML 주소를 바로 열어도 똑같이 막는다.
  for (const path of [`/api/public/forms/${slug}/page`, `/api/campaigns/${id}/preview`]) {
    await page.goto(path);
    expect(await resultOf(page.mainFrame()), path).toEqual(BLOCKED);
  }
});

test("같은 코드도 격리하지 않으면 관리자 API를 읽을 수 있다", async ({ page }) => {
  // 위 테스트가 격리 덕분에 통과하는지 확인하는 기준이다.
  await page.goto("/admin");
  expect(await page.evaluate(async () => (await fetch("/api/campaigns")).status)).toBe(200);
});
