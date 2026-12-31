import { buildFixPrompt } from "@/lib/prompt";
import type { UploadProblem } from "@/lib/upload-html";
import { CopyPrompt } from "./copy-prompt";
import { IssueList } from "./issue-list";

/** 올리지 못한 이유와, 고칠 수 있으면 AI에 붙여 넣을 수정 요청문 */
export function UploadError({ problem: { message, issues } }: { problem: UploadProblem }) {
  return (
    <div role="alert" className="grid gap-3 rounded-xl border border-destructive/40 p-4">
      <p className="font-bold text-destructive">{message}</p>
      {issues.length > 0 && (
        <>
          <IssueList issues={issues} />
          <p className="text-sm text-muted-foreground">
            페이지를 만든 AI에 수정 요청문을 붙여 넣고, 새로 받은 파일을 올려 주세요.
          </p>
          <CopyPrompt text={buildFixPrompt(issues)} />
        </>
      )}
    </div>
  );
}
