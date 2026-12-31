import { execFileSync } from "node:child_process";
import { join } from "node:path";

export const BASE_URL = "http://localhost:3100";
export const ADMIN = { email: "admin@example.com", password: "change-me-1234" };
export const LOGIN_STATE = join(__dirname, ".auth.json");

/** 앱 전체를 테스트 전용 이름으로 켜고 끈다. */
export function compose(...args: string[]) {
  const root = join(__dirname, "..");
  execFileSync(
    "docker",
    [
      "compose",
      ...["-p", "lead-magnet-e2e", "--env-file", join(root, ".env.example")],
      ...["-f", join(root, "docker-compose.yml"), "-f", join(__dirname, "compose.yml")],
      ...args,
    ],
    { stdio: "inherit", env: { ...process.env, APP_ORIGIN: BASE_URL } },
  );
}
