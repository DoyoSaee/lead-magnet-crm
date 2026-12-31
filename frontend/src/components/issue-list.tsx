import type { HtmlIssue } from "@/lib/html-file";

export function IssueList({ issues }: { issues: HtmlIssue[] }) {
  return (
    <ul className="grid list-disc gap-1 pl-5 text-sm break-words">
      {issues.map((issue) => (
        <li key={issue.code}>{issue.message}</li>
      ))}
    </ul>
  );
}
