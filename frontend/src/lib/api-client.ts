export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

/** 브라우저에서 API를 호출한다. 실패하면 화면에 보여줄 메시지로 오류를 던진다. */
export async function callApi<T>(
  path: string,
  method: "GET" | "POST" | "PUT" | "DELETE",
  body?: unknown,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: method === "GET" ? undefined : JSON.stringify(body ?? {}),
    });
  } catch {
    throw new Error("서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
  }
  if (response.status === 204) return undefined as T;
  if (response.ok) return response.json();
  if (response.status === 401) {
    // 새로 고치면 관리자 화면이 로그인 화면으로 보낸다.
    window.location.reload();
    throw new Error("다시 로그인해 주세요.");
  }
  const { message } = await response.json().catch(() => ({ message: undefined }));
  throw new ApiError(
    [message].flat().filter(Boolean).join(" ") || "처리하지 못했어요. 다시 시도해 주세요.",
    response.status,
  );
}

export const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : "처리하지 못했어요.";
