import { CopyPrompt } from "@/components/copy-prompt";
import { IssueList } from "@/components/issue-list";
import type { HtmlIssue } from "@/lib/html-file";
import { buildFixPrompt } from "@/lib/prompt";

/** 올린 페이지에서 확인할 점과 AI 수정 요청문 */
export function WarningBox({ issues }: { issues: HtmlIssue[] }) {
  return (
    <section className="grid gap-3 rounded-xl bg-warning-soft p-4 text-warning">
      <h2 className="font-bold">올렸지만 확인이 필요해요</h2>
      <IssueList issues={issues} />
      <details>
        <summary className="cursor-pointer py-2 text-sm font-bold">AI 수정 요청문 보기</summary>
        <CopyPrompt text={buildFixPrompt(issues)} />
      </details>
    </section>
  );
}
