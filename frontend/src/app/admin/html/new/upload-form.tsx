"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { CopyPrompt } from "@/components/copy-prompt";
import { IssueList } from "@/components/issue-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { buildFixPrompt, type HtmlIssue } from "@/lib/html-file";

export function UploadForm() {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [issues, setIssues] = useState<HtmlIssue[]>([]);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = new FormData(event.currentTarget);
    setPending(true);
    setMessage("");
    setIssues([]);
    try {
      const response = await fetch("/api/html-files", { method: "POST", body });
      if (response.ok) {
        const { id } = await response.json();
        router.push(`/admin/html/${id}`);
        return;
      }
      if (response.status === 401) {
        router.replace("/login");
        return;
      }
      if (response.status === 413) {
        setMessage("2MB보다 작은 파일만 올릴 수 있어요.");
      } else {
        const result = await response.json().catch(() => ({}));
        setMessage(result.message ?? "올리지 못했어요. 다시 시도해 주세요.");
        setIssues(result.errors ?? []);
      }
    } catch {
      setMessage("서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
    }
    setPending(false);
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-3">
      <Label htmlFor="file">AI가 만들어 준 파일</Label>
      <p id="file-help" className="text-sm text-muted-foreground">
        이름이 .html로 끝나는 파일이에요. 2MB까지 올릴 수 있어요.
      </p>
      <Input
        id="file"
        name="file"
        type="file"
        aria-describedby="file-help"
        accept=".html,.htm,text/html"
        required
        className="h-11 py-2"
      />
      <Button type="submit" disabled={pending} className="h-12 w-full text-base sm:w-fit sm:px-6">
        {pending ? "확인하는 중…" : "올리기"}
      </Button>
      {message && (
        <div role="alert" className="grid gap-3 rounded-xl border border-destructive/40 p-4">
          <p className="font-medium text-destructive">{message}</p>
          {issues.length > 0 && (
            <>
              <IssueList issues={issues} />
              <p className="text-sm text-muted-foreground">
                페이지를 만든 AI에 아래 요청문을 붙여 넣고, 새로 받은 파일을 올려 주세요.
              </p>
              <CopyPrompt text={buildFixPrompt(issues)} />
            </>
          )}
        </div>
      )}
    </form>
  );
}
