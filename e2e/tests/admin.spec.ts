import { expect, test } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { LOGIN_STATE } from "../stack";
import { adminApi, apply, formOf, htmlFile, openForm, publish, SAMPLE } from "./helpers";

test("비밀번호가 틀리면 이유를 알려주고 관리자 화면을 열지 않는다", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("이메일").fill("nobody@example.com");
  await page.getByLabel("비밀번호").fill("wrong-password");
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page.getByText("이메일 또는 비밀번호가 맞지 않아요.")).toBeVisible();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login$/);
});

test("데모 서버에서는 버튼 하나로 로그인하고, 데모용이라고 알려준다", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByText(/데모에만 넣은 버튼입니다/)).toBeVisible();
  await page.getByRole("button", { name: "테스트 계정으로 둘러보기" }).click();
  await expect(page).toHaveURL(/\/admin$/);
});

/** AI가 고쳐 준 것처럼 샘플 페이지를 바꾼다. */
const edited = (change: (html: string) => string) => ({
  name: "edited.html",
  mimeType: "text/html",
  buffer: Buffer.from(change(readFileSync(SAMPLE, "utf8"))),
});

test.describe("로그인한 운영자", () => {
  test.use({ storageState: LOGIN_STATE });

  test("신청서가 없는 페이지는 이유와 AI 수정 요청문을 보여주고 막는다", async ({ page }) => {
    await page.goto("/admin/campaigns/new");
    await page.locator('input[type="file"]').setInputFiles(htmlFile("<h1>소개만 있어요</h1>"));
    await expect(page.getByText("입력칸과 신청 버튼을 묶은 신청서가 없어요.")).toBeVisible();
    await expect(page.getByRole("button", { name: /복사/ }).last()).toBeVisible();
    await expect(page.getByRole("button", { name: "다음" })).toBeDisabled();
  });

  test("페이지가 올라가는 동안 적은 캠페인 이름을 지우지 않는다", async ({ page }) => {
    let finishUpload = () => {};
    const uploading = new Promise<void>((resolve) => (finishUpload = resolve));
    await page.route("**/api/html-files", async (route) => {
      await uploading;
      await route.continue();
    });
    await page.goto("/admin/campaigns/new");
    await page.locator('input[type="file"]').setInputFiles(SAMPLE);
    await page.getByLabel("캠페인 이름").fill("내가 적은 이름");
    finishUpload();
    await expect(page.getByRole("button", { name: "다음" })).toBeEnabled();
    await expect(page.getByLabel("캠페인 이름")).toHaveValue("내가 적은 이름");
  });

  test("AI 요청문에 적은 모집 기간을 페이지에서 읽어 채우고, 다르면 알려준다", async ({
    page,
    context,
  }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto("/admin/campaigns/new");
    await page.getByText("AI에게 부탁하기").click();
    await page.getByLabel("시작일", { exact: true }).fill("2099-01-05");
    await page.getByLabel("마감일", { exact: true }).fill("2099-01-10");
    await page.getByRole("button", { name: /복사/ }).click();
    const tag =
      '<meta name="start-date" content="2099-01-05"> <meta name="deadline" content="2099-01-10">';
    await expect
      .poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toContain(
        `2099년 1월 5일부터 2099년 1월 10일까지. 페이지에 잘 보이게 적고, <head>에 ${tag}`,
      );

    await page.locator('input[type="file"]').setInputFiles(
      htmlFile(`${tag}<form><input type="tel" name="tel" aria-label="연락처" required>
          <button>신청</button></form>`),
    );
    const deadline = page.getByLabel("모집 마감일");
    await expect(page.getByLabel("모집 시작일")).toHaveValue("2099-01-05");
    await expect(deadline).toHaveValue("2099-01-10");
    await deadline.fill("2099-01-12");
    await expect(
      page.getByText("신청 페이지에는 2099. 1. 5.부터 2099. 1. 10.까지라고 적혀 있어요."),
    ).toBeVisible();
    await page.getByLabel("캠페인 이름").fill("마감일 시험");
    await page.getByRole("button", { name: "다음" }).click();
    await expect(page.getByText("2099. 1. 5. ~ 1. 12.")).toBeVisible();
    await page.getByRole("button", { name: "공개하고 링크 만들기" }).click();
    await expect(page.getByText("신청 페이지를 공개했어요.")).toBeVisible();
    await page.goto("/admin");
    const card = page.getByRole("listitem").filter({ hasText: "마감일 시험" });
    await expect(card).toContainText("모집 2099. 1. 5. ~ 1. 12.");
    await expect(card).toContainText(/\d{4}\. \d+\. \d+\. 생성/);
    await expect(card).toContainText("모집 예정");
  });

  test("신청이 들어오지 않는 페이지는 공개하지 못하고 직접 확인하게 한다", async ({ page }) => {
    await page.goto("/admin/campaigns/new");
    await page.locator('input[type="file"]').setInputFiles(
      htmlFile(`<form><input type="tel" name="tel" aria-label="연락처" required>
        <button onclick="event.preventDefault()">신청</button></form>`),
    );
    await page.getByRole("button", { name: "다음" }).click();
    await expect(page.getByRole("heading", { name: "직접 신청해 보세요" })).toBeVisible({
      timeout: 15_000,
    });
    await expect(formOf(page).getByLabel("연락처")).toBeVisible();
    await expect(page.getByRole("button", { name: "공개하고 링크 만들기" })).toHaveCount(0);
  });

  test("신청 버튼까지 갈 수 없는 페이지는 자동 확인을 통과하지 못한다", async ({ page }) => {
    await page.goto("/admin/campaigns/new");
    await page.locator('input[type="file"]').setInputFiles(
      htmlFile(`<form><div><input type="tel" name="tel" aria-label="연락처" required>
        <button type="button" onclick="missing.next()">다음</button></div>
        <div style="display:none"><button>신청</button></div></form>`),
    );
    await page.getByRole("button", { name: "다음" }).click();
    await expect(page.getByRole("heading", { name: "직접 신청해 보세요" })).toBeVisible({
      timeout: 15_000,
    });
  });

  test("연락처 칸을 찾지 못했을 때만 어느 칸인지 묻는다", async ({ page }) => {
    await page.goto("/admin/campaigns/new");
    await page.locator('input[type="file"]').setInputFiles(
      htmlFile(`<form><label>별명 <input name="a" required></label>
        <label>어디로 알려드릴까요 <input name="b" required></label>
        <button>신청</button></form>`),
    );
    await page.getByRole("button", { name: "다음" }).click();
    await expect(
      page.getByRole("heading", { name: "연락처를 적는 칸은 어느 건가요?" }),
    ).toBeVisible();
    await expect(page.getByRole("button", { name: "다음" })).toBeDisabled();
    await page.getByLabel("어디로 알려드릴까요").check();
    await page.getByRole("button", { name: "다음" }).click();
    await expect(page.getByRole("heading", { name: "직접 신청해 보세요" })).toBeVisible({
      timeout: 15_000,
    });
    await formOf(page).getByLabel("별명").fill("하늘");
    await formOf(page).getByLabel("어디로 알려드릴까요").fill("010-0000-1234");
    await formOf(page).getByRole("button", { name: "신청" }).click();
    await expect(page.getByRole("heading", { name: "공개할 준비가 됐어요" })).toBeVisible();
  });

  test("공개하기 전에 질문을 빼면, AI가 준 파일에서 빠졌는지 확인하고 다시 공개 준비를 한다", async ({
    page,
  }) => {
    await page.goto("/admin/campaigns/new");
    await page.locator('input[type="file"]').setInputFiles(SAMPLE);
    await page.getByRole("button", { name: "다음" }).click();
    await page.getByRole("link", { name: "질문·글·모집 기간 수정하기" }).click();

    await expect(page.getByRole("button", { name: "휴대폰 번호 빼기" })).toHaveCount(0);
    await page.getByRole("button", { name: "운동 경험 빼기" }).click();
    await page.getByRole("button", { name: "운동 경험 되돌리기" }).click();
    await page.getByRole("button", { name: "목표 체중(kg) 빼기" }).click();
    await page.getByRole("button", { name: "요청문 복사" }).click();
    await page
      .locator('input[type="file"]')
      .setInputFiles(edited((html) => html.replace(/<label>목표 체중.*<\/label>/, "")));
    await expect(page.getByText("'목표 체중(kg)' 질문을 뺐어요")).toBeVisible();
    await expect(page.getByText("원래 있던 질문 3개가 그대로예요")).toBeVisible();
    await page.getByRole("button", { name: "저장하기" }).click();
    await expect(page.getByRole("heading", { name: "공개할 준비가 됐어요" })).toBeVisible();
    await expect(page.getByText("목표 체중(kg)")).toHaveCount(0);
  });

  test("공개한 뒤 질문을 추가해도 링크와 명단이 그대로고, 잘못 고친 파일은 막는다", async ({
    page,
    context,
    browser,
  }) => {
    const { id, urls } = await publish(await adminApi());
    const early = await (await browser.newContext()).newPage();
    await openForm(early, urls.X);
    await apply(early, "먼저신청", "01012345678");
    await expect(early.getByRole("heading", { name: "신청이 완료되었어요" })).toBeVisible();

    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(`/admin/campaigns/${id}`);
    await page.getByRole("link", { name: "수정하기" }).click();
    await expect(page.getByRole("button", { name: /빼기$/ })).toHaveCount(0);
    const more = page.getByRole("button", { name: "질문 추가" });
    await more.click();
    await page.getByLabel("추가할 질문").fill("생년월일");
    await page.getByLabel("날짜", { exact: true }).check();
    // 새로 추가하면 앞의 질문은 한 줄로 접힌다.
    await more.click();
    await expect(page.getByText("날짜, 필수")).toBeVisible();
    await expect(page.getByLabel("추가할 질문")).toHaveCount(1);
    await page.getByLabel("추가할 질문").fill("사는 곳");
    await page.getByLabel("하나 고르기", { exact: true }).check();
    await expect(page.getByRole("button", { name: "요청문 복사" })).toBeDisabled();
    await page.getByLabel(/선택지/).fill("서울\n그 밖");
    await more.click();
    await page.getByRole("button", { name: "새 질문 빼기" }).click();
    await page.getByRole("button", { name: "요청문 복사" }).click();
    const prompt = () => page.evaluate(() => navigator.clipboard.readText());
    await expect.poll(prompt).toContain('<input type="date" name="question_1" required>');
    expect(await prompt()).toContain('name="question_2" required> 선택지는 서울 / 그 밖');
    expect(await prompt()).toContain('휴대폰 번호: name="tel"');
    expect(await prompt()).toContain("<title>4주 다이어트 식단표 무료 배포</title>");

    const file = page.locator('input[type="file"]');
    const save = page.getByRole("button", { name: "저장하기" });
    await file.setInputFiles(edited((html) => html.replace("운동 경험", "나이대")));
    await expect(
      page.getByText("'생년월일' 질문이 추가되지 않았어요", { exact: true }),
    ).toBeVisible();
    await expect(
      page.getByText("'운동 경험' 질문이 '나이대' 질문으로 바뀌었어요", { exact: true }),
    ).toBeVisible();
    await expect(save).toBeDisabled();

    // 새 질문의 선택지와 필수 여부, 원래 질문의 선택지, 동의 칸까지 본다.
    await file.setInputFiles(
      edited((html) =>
        html
          .replace(/<label class="consent">.*<\/label>/, "")
          .replaceAll("가끔", "매년")
          .replace(
            "<button",
            `<label>생년월일 <input type="date" name="question_1"></label>
            <fieldset><legend>사는 곳</legend>
              <label><input type="radio" name="question_2" value="a" required> 대전</label>
              <label><input type="radio" name="question_2" value="b"> 울산</label></fieldset><button`,
          ),
      ),
    );
    for (const text of [
      "'생년월일' 질문의 필수 여부가 부탁한 것과 달라요",
      "'사는 곳' 질문의 선택지가 부탁한 것과 달라요",
      "'운동 경험' 질문의 선택지가 바뀌었어요",
    ]) {
      await expect(page.getByText(text, { exact: true })).toBeVisible();
    }
    await expect(page.getByText(/^'개인정보.* 체크가 없어졌어요$/)).toBeVisible();
    await expect(save).toBeDisabled();

    const added = `<label>생년월일 <input type="date" name="question_1" required></label>
      <fieldset><legend>사는 곳</legend>
        <label><input type="radio" name="question_2" value="서울" required> 서울</label>
        <label><input type="radio" name="question_2" value="그 밖"> 그 밖</label></fieldset>`;
    await file.setInputFiles(edited((html) => html.replace("<button", `${added}<button`)));
    await expect(page.getByText("'생년월일' 질문이 추가됐어요")).toBeVisible();
    await expect(page.getByText("'사는 곳' 질문이 추가됐어요")).toBeVisible();
    await expect(page.getByText("원래 있던 질문 4개가 그대로예요")).toBeVisible();
    await save.click();
    await expect(page.getByText(/에 페이지를 고쳤어요/)).toBeVisible();

    const late = await (await browser.newContext()).newPage();
    await openForm(late, urls.X);
    await formOf(late).getByLabel("생년월일").fill("1998-03-02");
    await formOf(late).getByLabel("서울").check();
    await apply(late, "나중신청", "01098765432");
    await expect(late.getByRole("heading", { name: "신청이 완료되었어요" })).toBeVisible();
    await page.getByRole("link", { name: "신청자", exact: true }).click();
    await expect(page.getByText("먼저신청")).toBeVisible();
    await expect(page.getByText("1998-03-02")).toBeVisible();
  });

  test("바꾼 페이지로 신청이 안 되면 이름도, 끝낸 모집도 그대로 둔다", async ({ page }) => {
    const { id, name, urls } = await publish(await adminApi());
    await page.goto(`/admin/campaigns/${id}`);
    await page.getByRole("button", { name: "모집 끝내기" }).click();
    await expect(page.getByText("모집 끝남")).toBeVisible();
    await page.getByRole("link", { name: "수정하기" }).click();
    await page.getByLabel("캠페인 이름").fill("바꾼 이름");
    await page.getByLabel("모집 마감일").fill("2099-01-10");
    await page
      .locator('input[type="file"]')
      .setInputFiles(edited((html) => html.replace('name="tel"', 'name="tel" disabled')));
    await page.getByRole("button", { name: "저장하기" }).click();
    await expect(page.getByRole("heading", { name: "직접 신청해 보세요" })).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText(/'휴대폰 번호'을\(를\) 입력해 주세요/)).toBeVisible();
    await page.goto(`/admin/campaigns/${id}`);
    await expect(page.getByRole("heading", { name })).toBeVisible();
    await page.goto(urls.X);
    await expect(page.getByRole("heading", { name: "모집이 끝났어요" })).toBeVisible();
  });

  test("한 기기에서 여러 명이 신청하면 모두 저장하고, 방문자가 1명인 이유를 알려준다", async ({
    page,
    browser,
  }) => {
    const { id, urls } = await publish(await adminApi());
    const shared = await (await browser.newContext()).newPage();
    await openForm(shared, urls.X);
    await apply(shared, "김지우", "01012345678");
    await expect(shared.getByRole("heading", { name: "신청이 완료되었어요" })).toBeVisible();
    await page.goto(`/admin/campaigns/${id}`);
    const reason = page.getByText("한 기기에서 여러 번 신청하면");
    await expect(page.getByText(/그중 1명이 신청했어요/)).toBeVisible();
    await expect(reason).toHaveCount(0);

    await openForm(shared, urls.X);
    await apply(shared, "이서준", "01098765432");
    await expect(shared.getByRole("heading", { name: "신청이 완료되었어요" })).toBeVisible();
    await page.reload();
    await expect(reason).toBeVisible();
    await expect(page.getByRole("row", { name: /X/ })).toContainText("2건");
    await expect(page.getByRole("row", { name: /X/ })).toContainText("100%");
  });

  test("보관함에서 날짜로 찾고, 골라서 한 번에 내려받거나 지운다", async ({ page }) => {
    const api = await adminApi();
    await publish(api);
    for (const title of ["지울 페이지 1", "지울 페이지 2"]) {
      const file = htmlFile('<form><input name="tel" type="tel"><button>신청</button></form>');
      file.buffer = Buffer.from(file.buffer.toString().replace("시험 페이지", title));
      await api.post("/api/html-files", { multipart: { file } });
    }
    await page.goto("/admin/html");
    const row = (name: string) => page.getByRole("listitem").filter({ hasText: name });
    // 캠페인에서 쓰는 페이지는 내려받을 수만 있다.
    const used = row("캠페인에서 쓰는 중").first().getByRole("checkbox");
    const remove = page.getByRole("button", { name: "삭제", exact: true });
    const download = page.getByRole("button", { name: "다운로드" });
    const downloaded = async () => {
      const [file] = await Promise.all([page.waitForEvent("download"), download.click()]);
      return { name: file.suggestedFilename(), path: await file.path() };
    };
    await used.check();
    await expect(remove).toBeDisabled();
    const single = await downloaded();
    expect(single.name).toMatch(/\.html$/);
    expect(readFileSync(single.path, "utf8")).toMatch(/^<!doctype html>/i);
    await used.uncheck();

    await page.getByLabel("지울 페이지 1 선택").check();
    await page.getByLabel("지울 페이지 2 선택").check();
    await expect(page.getByText("2개 선택")).toBeVisible();
    const zip = await downloaded();
    expect(zip.name).toBe("신청 페이지.zip");
    // 압축을 풀면 올린 그대로 나온다.
    const unzipped = execFileSync("unzip", ["-p", zip.path], { encoding: "utf8" });
    expect(unzipped.match(/<title>.*?<\/title>/g)?.sort()).toEqual([
      "<title>지울 페이지 1</title>",
      "<title>지울 페이지 2</title>",
    ]);
    page.on("dialog", (dialog) => dialog.accept());
    await remove.click();
    await expect(page.getByText("2개를 삭제했어요.")).toBeVisible();
    await expect(row("지울 페이지")).toHaveCount(0);

    await page.getByLabel("만든 날짜 끝").fill("2020-01-01");
    await page.getByRole("button", { name: "찾기" }).click();
    await expect(page.getByText("이 기간에 만든 페이지가 없어요.")).toBeVisible();
    await page.getByRole("link", { name: "전체 보기" }).click();
    await expect(page.getByLabel("만든 날짜 끝")).toHaveValue("");
    await expect(row("캠페인에서 쓰는 중").first()).toBeVisible();
  });

  test("링크를 복사하고, 복사하지 못하면 알려준다", async ({ page, context }) => {
    const { id, urls } = await publish(await adminApi());
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await page.goto(`/admin/campaigns/${id}/links`);
    await page.getByRole("button", { name: "스레드 링크 복사" }).click();
    await expect(page.getByText("복사됨")).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(urls.THREADS);

    await page.evaluate(() => {
      navigator.clipboard.writeText = () => Promise.reject(new Error("막힘"));
    });
    await page.getByRole("button", { name: "X 링크 복사" }).click();
    await expect(page.getByText(/복사하지 못했어요/)).toBeVisible();
  });

  test("모집을 끝내면 링크에 안내가 나오고 명단은 남으며, 다시 받을 수 있다", async ({
    page,
    browser,
  }) => {
    const { id, urls } = await publish(await adminApi());
    const visitor = await (await browser.newContext()).newPage();
    await openForm(visitor, urls.X);
    await apply(visitor, "김지우", "01012345678");
    await expect(visitor.getByText("신청이 완료되었어요")).toBeVisible();
    const late = await (await browser.newContext()).newPage();
    await openForm(late, urls.X);

    await page.goto(`/admin/campaigns/${id}/submissions`);
    await page.getByRole("button", { name: "모집 끝내기" }).click();
    await expect(page.getByText("모집 끝남")).toBeVisible();
    await expect(page.getByText("김지우")).toBeVisible();

    // 이미 열어 둔 사람과 새로 연 사람 모두에게 알려준다.
    await apply(late, "늦은 사람", "01055556666");
    await expect(late.getByText("모집이 끝나서 신청할 수 없어요.")).toBeVisible();
    await late.goto(urls.YOUTUBE);
    await expect(late.getByRole("heading", { name: "모집이 끝났어요" })).toBeVisible();

    await page.getByRole("button", { name: "다시 모집하기" }).click();
    await expect(page.getByText("공개 중")).toBeVisible();
    await openForm(late, urls.YOUTUBE);
  });

  test("시작일 전에는 링크에 시작일을 알려주고, 시작일을 지우면 바로 신청을 받는다", async ({
    page,
    browser,
  }) => {
    const api = await adminApi();
    const campaign = await publish(api);
    const visitor = await browser.newPage();

    await page.goto(`/admin/campaigns/${campaign.id}/edit`);
    await page.getByLabel("모집 시작일").fill("2099-01-05");
    await page.getByRole("button", { name: "저장하기" }).click();
    await expect(page.getByText("2099. 1. 5.부터 신청을 받아요.")).toBeVisible();
    await expect(page.getByText("모집 예정")).toBeVisible();
    await visitor.goto(campaign.urls.X);
    await expect(
      visitor.getByRole("heading", { name: "2099. 1. 5.부터 신청할 수 있어요" }),
    ).toBeVisible();
    await expect(visitor.locator("iframe")).toHaveCount(0);
    expect((await campaign.total()).visits).toBe(0);

    await page.goto(`/admin/campaigns/${campaign.id}/edit`);
    await page.getByLabel("모집 시작일").fill("");
    await page.getByRole("button", { name: "저장하기" }).click();
    await expect(page.getByText("공개 중")).toBeVisible();
    await openForm(visitor, campaign.urls.X);
    await apply(visitor, "김지우", "01012345678");
    await expect(visitor.getByRole("heading", { name: "신청이 완료되었어요" })).toBeVisible();
  });

  test("목록에서도 모집을 끝내고 다시 받을 수 있다", async ({ page }) => {
    const { name } = await publish(await adminApi());
    await page.goto("/admin");
    const card = page.getByRole("listitem").filter({ hasText: name });
    await card.getByRole("button", { name: `${name} 모집 끝내기` }).click();
    await expect(card.getByText("모집 끝남")).toBeVisible();
    await card.getByRole("button", { name: `${name} 다시 모집하기` }).click();
    await expect(card.getByText("공개 중")).toBeVisible();
  });

  test("캠페인을 삭제하면 목록에서 사라지고 공유한 링크가 닫힌다", async ({ page, browser }) => {
    const { name, urls } = await publish(await adminApi());
    await page.goto("/admin");
    // 목록을 열어 둔 사이에 들어온 신청도 함께 지워진다고 알려준다.
    const visitor = await (await browser.newContext()).newPage();
    await openForm(visitor, urls.X);
    await apply(visitor, "김지우", "01012345678");
    await expect(visitor.getByText("신청이 완료되었어요")).toBeVisible();
    // 건수를 다시 읽기 전에는 지울 수 없다.
    let answer = () => {};
    const answered = new Promise<void>((resolve) => (answer = resolve));
    await page.route(/_rsc=/, async (route) => {
      await answered;
      await route.continue();
    });
    await page.getByRole("button", { name: `${name} 삭제` }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByRole("button", { name: "삭제하기" })).toBeDisabled();
    await expect(dialog.getByText("0건")).toHaveCount(0);
    answer();
    await expect(dialog.getByText("공유한 링크가 더는 열리지 않아요.")).toBeVisible();
    await expect(dialog.getByText("신청자 명단 1건과 방문 기록도 지워져요.")).toBeVisible();
    await dialog.getByRole("button", { name: "삭제하기" }).click();
    await expect(page.getByRole("button", { name: `${name} 삭제` })).toHaveCount(0);
    await page.goto(urls.X);
    await expect(page.getByText("신청 페이지를 찾을 수 없어요")).toBeVisible();
  });
});
