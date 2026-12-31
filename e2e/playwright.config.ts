import { defineConfig, devices } from "@playwright/test";
import { BASE_URL } from "./stack";

export default defineConfig({
  testDir: "tests",
  globalSetup: "./setup.ts",
  globalTeardown: "./teardown.ts",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: "list",
  use: { baseURL: BASE_URL, locale: "ko-KR", trace: "retain-on-failure" },
  projects: [
    { name: "PC", use: devices["Desktop Chrome"] },
    // 신청 링크는 대부분 폰에서 열리므로 전체 흐름은 폰 크기로도 확인한다.
    {
      name: "폰",
      testMatch: "flow.spec.ts",
      use: { ...devices["Pixel 7"], viewport: { width: 360, height: 740 } },
    },
  ],
});
