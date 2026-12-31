import { expect, test } from "@playwright/test";
import { ADMIN } from "../stack";
import { apply, formOf, SAMPLE } from "./helpers";

test("로그인하고 페이지를 올려 공개하면, 채널 링크로 받은 신청이 명단과 성과에 나온다", async ({
  page,
  browser,
}, { project }) => {
  const campaign = `1월 식단표 ${project.name}`;

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login$/);
  await page.getByLabel("이메일").fill(ADMIN.email);
  await page.getByLabel("비밀번호").fill(ADMIN.password);
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page).toHaveURL(/\/admin$/);

  await page.goto("/admin/campaigns/new");
  await page.locator('input[type="file"]').setInputFiles(SAMPLE);
  await expect(page.getByLabel("캠페인 이름")).toHaveValue("4주 다이어트 식단표 무료 배포");
  await page.getByLabel("캠페인 이름").fill(campaign);
  await page.getByRole("button", { name: "다음" }).click();

  // 앱이 예시 값으로 스스로 신청해 본다.
  await expect(page.getByRole("heading", { name: "공개할 준비가 됐어요" })).toBeVisible();
  await expect(page.getByText("목표 체중(kg)")).toBeVisible();
  await page.getByRole("button", { name: "공개하고 링크 만들기" }).click();
  await expect(page.getByText("신청 페이지를 공개했어요.")).toBeVisible();
  const links = page.getByRole("link", { name: /\/f\// });
  await expect(links).toHaveCount(4);
  const youtube = await page
    .getByRole("listitem")
    .filter({ hasText: "유튜브" })
    .getByRole("link", { name: /\/f\// })
    .getAttribute("href");

  // 방문자는 로그인하지 않은 다른 브라우저에서 연다.
  const visitor = await (await browser.newContext(project.use)).newPage();
  await visitor.goto(youtube!);
  // 신청 페이지가 옆으로 넘치지 않는다.
  const form = formOf(visitor).locator("html");
  await expect(form.getByLabel("성함")).toBeVisible();
  expect(await form.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
  await apply(visitor, "김지우", "01098765432");
  await expect(visitor.getByRole("heading", { name: "신청이 완료되었어요" })).toBeVisible();
  await expect(visitor.locator("iframe")).toHaveCount(0);

  await page.getByRole("link", { name: "성과", exact: true }).click();
  await expect(page.getByText("1명이 1번 찾아왔고, 그중 1명이 신청했어요.")).toBeVisible();
  const row = page.getByRole("row", { name: /유튜브/ });
  await expect(row).toContainText("1건");
  await expect(row).toContainText("100%");
  await expect(page.getByRole("row", { name: /인스타그램/ })).toContainText("0건");

  await page.getByRole("link", { name: "신청자", exact: true }).click();
  await page.getByRole("link", { name: "유튜브 1" }).click();
  await expect(page.getByText("김지우")).toBeVisible();
  await expect(page.getByRole("link", { name: "010-9876-5432" })).toBeVisible();
  await page.getByRole("link", { name: "인스타그램 0" }).click();
  await expect(page.getByText("인스타그램에서 들어온 신청은 아직 없어요.")).toBeVisible();
  await expect(page.getByText("김지우")).toBeHidden();

  // 화면이 옆으로 넘치지 않는다.
  for (const target of [page, visitor]) {
    expect(
      await target.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
  }
  await visitor.context().close();
});
