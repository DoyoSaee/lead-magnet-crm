import { type APIRequestContext, expect, type Page, request } from "@playwright/test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { BASE_URL, LOGIN_STATE } from "../stack";

export const SAMPLE = join(__dirname, "../../samples/diet-plan.html");

export const htmlFile = (body: string) => ({
  name: "page.html",
  mimeType: "text/html",
  buffer: Buffer.from(
    `<!doctype html><html><head><title>시험 페이지</title></head><body>${body}</body></html>`,
  ),
});

const sampleFile = () => ({
  name: "diet-plan.html",
  mimeType: "text/html",
  buffer: readFileSync(SAMPLE),
});

export const adminApi = () =>
  request.newContext({
    baseURL: BASE_URL,
    storageState: LOGIN_STATE,
    extraHTTPHeaders: { Origin: BASE_URL },
  });

/** 화면을 거치지 않고 캠페인을 공개한다. 공개한 뒤의 동작만 볼 때 쓴다. */
export async function publish(
  api: APIRequestContext,
  { file = sampleFile(), values }: { file?: ReturnType<typeof htmlFile>; values?: object } = {},
) {
  const json = async (response: Awaited<ReturnType<APIRequestContext["post"]>>) => {
    expect(response.ok(), await response.text()).toBe(true);
    return (await response.json()) as any; // 응답 모양은 API 통합 테스트에서 확인한다.
  };
  const html = await json(await api.post("/api/html-files", { multipart: { file } }));
  const name = `캠페인 ${crypto.randomUUID().slice(0, 8)}`;
  const { id } = await json(
    await api.post("/api/campaigns", { data: { name, htmlFileId: html.id } }),
  );
  await json(
    await api.post(`/api/campaigns/${id}/test-submission`, {
      data: { values: values ?? { user_nm: ["시험"], tel: ["01012345678"], agree: ["yes"] } },
    }),
  );
  const { links } = await json(await api.post(`/api/campaigns/${id}/publish`));
  const urls = Object.fromEntries(
    links.map((link: { channel: string; url: string }) => [link.channel, link.url]),
  ) as Record<"INSTAGRAM" | "X" | "YOUTUBE" | "THREADS", string>;
  return {
    id: id as string,
    name,
    urls,
    total: async () => (await json(await api.get(`/api/stats/campaigns/${id}`))).total,
    /** 올린 페이지를 고쳐서 바꾼다. */
    changePage: async (change: (html: string) => string) => {
      const buffer = Buffer.from(change(file.buffer.toString()));
      const next = await json(
        await api.post("/api/html-files", { multipart: { file: { ...file, buffer } } }),
      );
      const values = {
        user_nm: ["시험"],
        tel: ["01012345678"],
        agree: ["yes"],
        birth: ["2000-01-01"],
      };
      await json(
        await api.put(`/api/campaigns/${id}/page`, { data: { name, htmlFileId: next.id, values } }),
      );
    },
    submissions: async () => (await json(await api.get(`/api/campaigns/${id}/submissions`))).items,
  };
}

export const formOf = (page: Page) => page.frameLocator('iframe[title="신청 폼"]');

export const visitRecorded = (page: Page) =>
  page.waitForResponse((r) => r.url().endsWith("/visits") && r.status() === 204);

/** 신청 페이지를 열고 방문이 기록될 때까지 기다린다. */
export async function openForm(page: Page, url: string) {
  const recorded = visitRecorded(page);
  await page.goto(url);
  await recorded;
}

export async function apply(page: Page, name: string, phone: string) {
  const form = formOf(page);
  await form.getByLabel("성함").fill(name);
  await form.getByLabel("휴대폰 번호", { exact: true }).pressSequentially(phone);
  await form.getByLabel(/개인정보/).check();
  await form.getByRole("button", { name: "무료로 받기" }).click();
}
