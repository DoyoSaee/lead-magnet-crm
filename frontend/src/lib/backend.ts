import "server-only";
import { cookies } from "next/headers";
import { notFound, redirect } from "next/navigation";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:4000";

/** 서버 컴포넌트에서 로그인 쿠키를 붙여 백엔드를 호출한다. */
export async function requestBackend(path: string): Promise<Response> {
  const session = (await cookies()).get("session");
  return fetch(`${BACKEND_URL}/api${path}`, {
    headers: session ? { cookie: `session=${session.value}` } : {},
    cache: "no-store",
  });
}

export async function getFromBackend<T>(path: string): Promise<T> {
  const response = await requestBackend(path);
  if (response.status === 401) redirect("/login");
  if (response.status === 404) notFound();
  if (!response.ok) throw new Error("데이터를 불러오지 못했습니다.");
  return response.json();
}
