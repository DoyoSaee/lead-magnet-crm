import { expect, test } from "@playwright/test";
import { LOGIN_STATE } from "../stack";
import { adminApi, formOf, htmlFile, publish } from "./helpers";

test("비밀번호가 틀리면 이유를 알려주고 관리자 화면을 열지 않는다", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("이메일").fill("nobody@example.com");
  await page.getByLabel("비밀번호").fill("wrong-password");
  await page.getByRole("button", { name: "로그인" }).click();
  await expect(page.getByText("이메일 또는 비밀번호가 맞지 않아요.")).toBeVisible();
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login$/);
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

  test("캠페인을 삭제하면 목록에서 사라지고 공유한 링크가 닫힌다", async ({ page }) => {
    const { name, urls } = await publish(await adminApi());
    await page.goto("/admin");
    await page.getByRole("button", { name: `${name} 삭제` }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("공유한 링크가 더는 열리지 않아요.")).toBeVisible();
    await dialog.getByRole("button", { name: "삭제하기" }).click();
    await expect(page.getByRole("button", { name: `${name} 삭제` })).toHaveCount(0);
    await page.goto(urls.X);
    await expect(page.getByText("신청 페이지를 찾을 수 없어요")).toBeVisible();
  });
});
