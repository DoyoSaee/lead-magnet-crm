import "server-only";
import { cookies } from "next/headers";

export type Operator = { id: string; email: string };

/** 로그인한 운영자. 로그인하지 않았으면 null. */
export async function getOperator(): Promise<Operator | null> {
  const session = (await cookies()).get("session");
  if (!session) return null;
  const backendUrl = process.env.BACKEND_URL ?? "http://localhost:4000";
  const response = await fetch(`${backendUrl}/api/auth/me`, {
    headers: { cookie: `session=${session.value}` },
    cache: "no-store",
  });
  if (response.status === 401) return null;
  if (!response.ok) throw new Error("운영자 정보를 불러오지 못했습니다.");
  return response.json();
}
