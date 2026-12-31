import { expect, type Page, test } from "@playwright/test";
import { adminApi, apply, formOf, htmlFile, openForm, publish, visitRecorded } from "./helpers";

const MINUTE = 60_000;

test("번호에 하이픈을 넣고, 틀린 번호와 동의하지 않은 신청은 막는다", async ({ page }) => {
  const campaign = await publish(await adminApi());
  await openForm(page, campaign.urls.X);
  const phone = formOf(page).getByLabel("휴대폰 번호", { exact: true });

  // 넘친 숫자나 글자를 지우고 다른 번호로 저장하지 않는다.
  for (const wrong of ["010-1234-", "010-1234-56789", "010-5678-1O34"]) {
    await phone.fill("");
    await apply(page, "김지우", wrong);
    await expect(phone).toHaveValue(wrong);
    expect(await phone.evaluate((el: HTMLInputElement) => el.validationMessage)).toContain(
      "휴대폰 번호를 확인해 주세요.",
    );
  }

  await phone.fill("01012345678");
  await formOf(page)
    .getByLabel(/개인정보/)
    .uncheck();
  await formOf(page).getByRole("button", { name: "무료로 받기" }).click();
  await expect(phone).toBeVisible();
  expect(await campaign.submissions()).toHaveLength(0);
});

test("같은 번호로 다시 신청해도 처음 신청 한 건만 남는다", async ({ browser }) => {
  const campaign = await publish(await adminApi());
  for (const [name, url] of [
    ["처음", campaign.urls.INSTAGRAM],
    ["다시", campaign.urls.THREADS],
  ]) {
    const page = await (await browser.newContext()).newPage();
    await openForm(page, url);
    await apply(page, name, "01022223333");
    await expect(page.getByText("신청이 완료되었어요")).toBeVisible();
  }
  expect(await campaign.submissions()).toMatchObject([{ name: "처음", channel: "INSTAGRAM" }]);
});

test("30분 안에 다시 열면 같은 방문, 시크릿 창은 새 방문자로 센다", async ({ page, browser }) => {
  const campaign = await publish(await adminApi());
  const start = Date.now();
  const at = async (minutes: number) => {
    await page.clock.setFixedTime(start + minutes * MINUTE);
    await openForm(page, campaign.urls.X);
  };
  await at(0);
  await at(29);
  await at(58);
  expect(await campaign.total()).toMatchObject({ visits: 1, visitors: 1 });
  await at(88);
  expect(await campaign.total()).toMatchObject({ visits: 2, visitors: 1 });

  await openForm(await (await browser.newContext()).newPage(), campaign.urls.X);
  expect(await campaign.total()).toMatchObject({ visits: 3, visitors: 2 });
});

test("전화번호는 선택이고 이메일만 필수면 이메일만 적고 신청할 수 있다", async ({ page }) => {
  const campaign = await publish(await adminApi(), {
    file: htmlFile(`<form><label>이메일 <input type="email" name="mail" required></label>
      <label>휴대폰 번호 (선택) <input type="tel" name="tel"></label><button>신청</button></form>`),
    values: { mail: ["a@example.com"], tel: ["01012345678"] },
  });
  await openForm(page, campaign.urls.X);
  await formOf(page).getByLabel("이메일").fill("b@example.com");
  await formOf(page).getByRole("button", { name: "신청" }).click();
  await expect(page.getByText("신청이 완료되었어요")).toBeVisible();
  expect(await campaign.submissions()).toMatchObject([{ email: "b@example.com", phone: null }]);
});

const BIRTH = '<label>생년월일 <input type="date" name="birth" required></label>';
const addBirth = (html: string) => html.replace("<button", `${BIRTH}<button`);

/** 주소가 맞는 첫 요청을 붙잡아 두고, 놓아줄 함수를 돌려준다. */
async function hold(page: Page, url: RegExp) {
  let release = () => {};
  const released = new Promise<void>((resolve) => (release = resolve));
  await page.route(
    url,
    async (route) => {
      await released;
      await route.continue();
    },
    { times: 1 },
  );
  return release;
}

test("방문을 기록한 뒤 늦게 도착한 화면도 그때 본 페이지라서 답을 잃지 않는다", async ({
  page,
}) => {
  const campaign = await publish(await adminApi());
  const release = await hold(page, /\/page(\?|$)/);
  const recorded = visitRecorded(page);
  await page.goto(campaign.urls.X, { waitUntil: "commit" });
  await recorded;
  await campaign.changePage(addBirth);
  release();
  await expect(formOf(page).getByLabel("성함")).toBeVisible();
  await expect(formOf(page).getByLabel("생년월일")).toHaveCount(0);
  await apply(page, "김지우", "01012345678");
  await expect(page.getByText("신청이 완료되었어요")).toBeVisible();
});

test("방문을 기록하기 전에 페이지가 바뀌면 바뀐 페이지를 보여준다", async ({ page }) => {
  const campaign = await publish(await adminApi());
  const release = await hold(page, /\/visits$/);
  await page.goto(campaign.urls.X);
  await expect(formOf(page).getByLabel("성함")).toBeVisible();
  await campaign.changePage(addBirth);
  release();
  await formOf(page).getByLabel("생년월일").fill("1998-03-02");
  await apply(page, "김지우", "01012345678");
  await expect(page.getByText("신청이 완료되었어요")).toBeVisible();
  const [saved] = await campaign.submissions();
  expect(saved.extra).toEqual([{ label: "생년월일", values: ["1998-03-02"] }]);
  expect(await campaign.total()).toMatchObject({ visits: 1, submissions: 1 });
});

test("같은 브라우저에서 바뀐 페이지를 다시 열어도, 화면마다 보이는 질문으로 신청한다", async ({
  page,
  context,
}) => {
  const campaign = await publish(await adminApi());
  const done = (tab: Page) => expect(tab.getByText("신청이 완료되었어요")).toBeVisible();
  await openForm(page, campaign.urls.X);
  await apply(page, "먼저", "01011112222");
  await done(page);
  // 신청한 뒤에 다시 열어 둔 옛 페이지
  await openForm(page, campaign.urls.X);
  await campaign.changePage(addBirth);

  const tab = await context.newPage();
  await openForm(tab, campaign.urls.X);
  await formOf(tab).getByLabel("생년월일").fill("1998-03-02");
  await apply(tab, "새 페이지", "01033334444");
  await done(tab);
  await apply(page, "옛 페이지", "01055556666");
  await done(page);

  const saved = await campaign.submissions();
  expect(saved.map(({ name, extra }: any) => [name, extra.length])).toEqual([
    ["옛 페이지", 0],
    ["새 페이지", 1],
    ["먼저", 0],
  ]);
});

test("신청하는 도중에 방문자 쿠키가 바뀌어도 신청할 수 있다", async ({ page, context }) => {
  const campaign = await publish(await adminApi());
  await openForm(page, campaign.urls.X);
  await context.clearCookies({ name: "visitor" });
  await openForm(await context.newPage(), campaign.urls.YOUTUBE);

  await apply(page, "김지우", "01044445555");
  await expect(page.getByText("신청이 완료되었어요")).toBeVisible();
  expect(await campaign.submissions()).toMatchObject([{ channel: "X" }]);
});

test("신청을 보내지 못하면 알려주고, 적은 내용을 그대로 다시 보낼 수 있다", async ({ page }) => {
  const campaign = await publish(await adminApi());
  await openForm(page, campaign.urls.X);
  await page.route("**/submissions", (route) => route.abort());
  await apply(page, "김지우", "01066667777");
  await expect(page.getByText(/서버에 연결하지 못했어요/)).toBeVisible();

  await page.unroute("**/submissions");
  await formOf(page).getByRole("button", { name: "무료로 받기" }).click();
  await expect(page.getByText("신청이 완료되었어요")).toBeVisible();
  expect(await campaign.total()).toMatchObject({ visits: 1, submissions: 1 });
});

test("적은 내용이 너무 길면 알려주고, 줄이면 신청할 수 있다", async ({ page }) => {
  const campaign = await publish(await adminApi(), {
    file: htmlFile(`<form><label>연락처 <input type="tel" name="tel" required></label>
      <label>하고 싶은 말 <textarea name="memo"></textarea></label><button>신청</button></form>`),
    values: { tel: ["01012345678"] },
  });
  await openForm(page, campaign.urls.X);
  const form = formOf(page);
  await form.getByLabel("연락처").fill("01012345678");
  await form.getByLabel("하고 싶은 말").fill("가".repeat(40_000));
  await form.getByRole("button", { name: "신청" }).click();
  await expect(page.getByText(/적은 내용이 너무 길어요/)).toBeVisible();

  await form.getByLabel("하고 싶은 말").fill("안녕하세요");
  await form.getByRole("button", { name: "신청" }).click();
  await expect(page.getByText("신청이 완료되었어요")).toBeVisible();
});

test("페이지에 원래 있던 제출 코드는 실행하지 않는다", async ({ page }) => {
  const campaign = await publish(await adminApi(), {
    file: htmlFile(`<form action="https://example.com/form" onsubmit="location.href='https://example.com/inline'">
      <label>연락처 <input type="tel" name="tel" required></label><button>신청</button></form>
      <script>
        document.querySelector('form').addEventListener('submit', function () {
          location.href = 'https://example.com/listener';
        });
      </script>`),
    values: { tel: ["01012345678"] },
  });
  const outside: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("example.com")) outside.push(request.url());
  });
  await openForm(page, campaign.urls.X);
  await formOf(page).getByLabel("연락처").fill("01088889999");
  await formOf(page).getByRole("button", { name: "신청" }).click();
  await expect(page.getByText("신청이 완료되었어요")).toBeVisible();
  expect(outside).toEqual([]);
  expect(await campaign.submissions()).toMatchObject([{ phone: "01088889999" }]);
});

test("미리 불러오기만 하고 보지 않은 페이지는 방문으로 세지 않는다", async ({ page }) => {
  const campaign = await publish(await adminApi());
  await page.addInitScript(() => {
    let visible = false;
    Object.defineProperty(document, "visibilityState", {
      get: () => (visible ? "visible" : "hidden"),
    });
    addEventListener("show-page", () => {
      visible = true;
      document.dispatchEvent(new Event("visibilitychange"));
    });
  });
  await page.goto(campaign.urls.X);
  await expect(formOf(page).getByLabel("성함")).toBeVisible();
  expect(await campaign.total()).toMatchObject({ visits: 0 });

  const recorded = visitRecorded(page);
  await page.evaluate(() => dispatchEvent(new Event("show-page")));
  await recorded;
  expect(await campaign.total()).toMatchObject({ visits: 1 });
});
