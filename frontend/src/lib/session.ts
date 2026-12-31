import "server-only";
import { requestBackend } from "./backend";

export type Operator = { id: string; email: string };

/** 로그인한 운영자. 로그인하지 않았으면 null. */
export async function getOperator(): Promise<Operator | null> {
  const response = await requestBackend("/auth/me");
  if (response.status === 401) return null;
  if (!response.ok) throw new Error("운영자 정보를 불러오지 못했습니다.");
  return response.json();
}
