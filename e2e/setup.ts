import { request } from "@playwright/test";
import { ADMIN, BASE_URL, compose, LOGIN_STATE } from "./stack";

export default async function setup() {
  compose("down", "-v");
  compose("up", "--build", "-d", "--wait");
  const api = await request.newContext({
    baseURL: BASE_URL,
    extraHTTPHeaders: { Origin: BASE_URL },
  });
  const response = await api.post("/api/auth/login", { data: ADMIN });
  if (!response.ok()) throw new Error(`로그인하지 못했습니다: ${response.status()}`);
  await api.storageState({ path: LOGIN_STATE });
  await api.dispose();
}
