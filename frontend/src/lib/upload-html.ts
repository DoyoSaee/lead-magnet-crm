import type { HtmlFile, HtmlIssue } from "./html-file";

export type UploadProblem = { message: string; issues: HtmlIssue[] };

/** HTML을 올리고 서버가 찾은 입력칸을 돌려받는다. 로그인이 풀렸으면 로그인 화면으로 보낸다. */
export async function uploadHtml(file: File): Promise<HtmlFile | UploadProblem> {
  const body = new FormData();
  body.append("file", file);
  try {
    const response = await fetch("/api/html-files", { method: "POST", body });
    const result = await response.json().catch(() => ({}));
    if (response.ok) return result;
    if (response.status === 401) window.location.reload();
    return {
      message:
        response.status === 413
          ? "2MB보다 작은 파일만 올릴 수 있어요."
          : (result.message ?? "올리지 못했어요. 다시 시도해 주세요."),
      issues: result.errors ?? [],
    };
  } catch {
    return { message: "서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.", issues: [] };
  }
}
