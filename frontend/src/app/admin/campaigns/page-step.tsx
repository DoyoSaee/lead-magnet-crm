"use client";

import { Archive, ChevronDown, Sparkles, Upload } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ChangeEvent, type FormEvent, useState } from "react";
import { CopyPrompt } from "@/components/copy-prompt";
import { IssueList } from "@/components/issue-list";
import { PageThumbnail } from "@/components/page-thumbnail";
import { WarningBox } from "@/components/warning-box";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { callApi, messageOf } from "@/lib/api-client";
import type { Campaign } from "@/lib/campaign";
import { formatDate, formatDay, lastDayOf } from "@/lib/format";
import type { HtmlFile, HtmlFileListItem, HtmlIssue } from "@/lib/html-file";
import { buildFixPrompt } from "@/lib/prompt";
import { cn } from "@/lib/utils";
import { PromptBuilder } from "./prompt-builder";

type Selected = Pick<HtmlFile, "id" | "name" | "warnings" | "deadline">;

/** 1단계: 신청 페이지와 캠페인 이름. campaign이 있으면 고치고 없으면 새로 만든다. */
export function PageStep({
  files,
  initialFile,
  campaign,
}: {
  files: HtmlFileListItem[];
  initialFile: Selected | null;
  campaign?: Campaign;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<Selected | null>(initialFile);
  // 직접 적은 이름이 없으면 고른 페이지의 이름을 쓴다.
  const [typedName, setTypedName] = useState(campaign?.name ?? null);
  const name = typedName ?? selected?.name ?? "";
  const savedDeadline = campaign?.closedAt ? lastDayOf(campaign.closedAt) : "";
  const [typedDeadline, setTypedDeadline] = useState(campaign ? savedDeadline : null);
  const deadline = typedDeadline ?? selected?.deadline ?? "";
  const [showArchive, setShowArchive] = useState(false);
  const [error, setError] = useState("");
  const [issues, setIssues] = useState<HtmlIssue[]>([]);
  const [pending, setPending] = useState<"file" | "save" | null>(null);

  function choose(file: Selected) {
    setSelected(file);
    setShowArchive(false);
  }

  function start(kind: "file" | "save") {
    setPending(kind);
    setError("");
    setIssues([]);
  }

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    const body = new FormData();
    body.append("file", file);
    start("file");
    try {
      const response = await fetch("/api/html-files", { method: "POST", body });
      const result = await response.json().catch(() => ({}));
      if (response.ok) {
        choose(result);
      } else if (response.status === 401) {
        window.location.reload();
      } else {
        setSelected(null);
        setError(
          response.status === 413
            ? "2MB보다 작은 파일만 올릴 수 있어요."
            : (result.message ?? "올리지 못했어요. 다시 시도해 주세요."),
        );
        setIssues(result.errors ?? []);
      }
    } catch {
      setError("서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
    }
    // 고친 파일의 이름이 같아도 다시 고를 수 있게 비운다.
    input.value = "";
    setPending(null);
  }

  async function handlePick(id: string) {
    start("file");
    try {
      choose(await callApi<HtmlFile>(`/html-files/${id}`, "GET"));
    } catch (reason) {
      setError(messageOf(reason));
    }
    setPending(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!selected) return;
    start("save");
    const body = { name: name.trim(), htmlFileId: selected.id, deadline: deadline || null };
    try {
      const unchanged =
        campaign?.name === body.name &&
        campaign.htmlFile.id === body.htmlFileId &&
        savedDeadline === deadline;
      const { id } = unchanged
        ? campaign
        : campaign
          ? await callApi<Campaign>(`/campaigns/${campaign.id}`, "PUT", body)
          : await callApi<Campaign>("/campaigns", "POST", body);
      router.push(`/admin/campaigns/${id}?step=test`);
    } catch (reason) {
      setError(messageOf(reason));
      setPending(null);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-5">
      <h1 className="sr-only">신청 페이지 올리기</h1>
      <div className="grid gap-3">
        <details className="group rounded-2xl border">
          <summary className="flex cursor-pointer list-none items-center gap-3 rounded-2xl bg-muted p-4 [&::-webkit-details-marker]:hidden">
            <Sparkles className="size-6 shrink-0 text-primary" aria-hidden />
            <span className="flex-1">
              <span className="block font-bold">페이지가 없나요? AI에게 부탁하기</span>
              <span className="block text-sm text-muted-foreground">
                빈칸만 채워서 복사하면 돼요.
              </span>
            </span>
            <ChevronDown className="size-5 shrink-0 group-open:rotate-180" aria-hidden />
          </summary>
          <div className="p-4">
            <PromptBuilder />
          </div>
        </details>

        <label
          className={cn(
            "flex cursor-pointer items-center gap-4 rounded-2xl border border-dashed border-primary bg-secondary/40 p-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring hover:bg-secondary",
            !selected && "min-h-32 flex-col justify-center gap-1.5 text-center",
          )}
        >
          <input
            type="file"
            accept=".html,.htm,text/html"
            aria-describedby="file-help"
            disabled={pending !== null}
            onChange={handleUpload}
            className="sr-only"
          />
          {selected ? (
            <>
              <PageThumbnail
                key={selected.id}
                src={`/api/html-files/${selected.id}/preview`}
                scale={0.2}
                className="h-24 w-18 shrink-0"
              />
              <span className="min-w-0 flex-1">
                <span className="line-clamp-2 font-bold break-words">{selected.name}</span>
                <span className="mt-1 block text-sm font-bold text-primary">
                  {pending === "file" ? "확인하고 있어요…" : "다른 파일로 바꾸기"}
                </span>
              </span>
            </>
          ) : (
            <>
              <Upload className="size-6" aria-hidden />
              <span className="font-bold text-primary">
                {pending === "file" ? "확인하고 있어요…" : "신청 페이지 올리기"}
              </span>
            </>
          )}
          <span
            id="file-help"
            className={cn("text-xs text-muted-foreground", selected && "sr-only")}
          >
            .html 파일 1개 · 최대 2MB
          </span>
        </label>

        {files.length > 0 && (
          <div>
            <Button
              type="button"
              variant="secondary"
              aria-expanded={showArchive}
              className="h-12 w-full bg-muted text-base text-foreground"
              onClick={() => setShowArchive(!showArchive)}
            >
              <Archive aria-hidden /> 보관함에서 고르기
            </Button>
            {showArchive && (
              <ul className="mt-2 max-h-96 divide-y overflow-y-auto rounded-xl border">
                {files.map((file) => (
                  <li key={file.id}>
                    <button
                      type="button"
                      disabled={pending !== null}
                      onClick={() => handlePick(file.id)}
                      className="flex w-full items-center gap-3 p-3 text-left hover:bg-muted"
                    >
                      <PageThumbnail
                        src={`/api/html-files/${file.id}/preview`}
                        scale={0.15}
                        className="h-18 w-14 shrink-0"
                      />
                      <span className="min-w-0">
                        <span className="line-clamp-2 font-bold break-words">{file.name}</span>
                        <span className="block text-xs text-muted-foreground">
                          {formatDate(file.createdAt)}
                          {file.warningCount > 0 && (
                            <span className="font-bold text-warning"> · 확인 필요</span>
                          )}
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {error && (
          <div role="alert" className="grid gap-3 rounded-xl border border-destructive/40 p-4">
            <p className="font-bold text-destructive">{error}</p>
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
        )}
        {selected && selected.warnings.length > 0 && <WarningBox issues={selected.warnings} />}
      </div>

      <div className="mt-6 grid gap-2">
        <Label htmlFor="name">캠페인 이름</Label>
        <Input
          id="name"
          value={name}
          onChange={(event) => setTypedName(event.target.value)}
          placeholder="예: 1월 식단표 이벤트"
          maxLength={100}
          required
          className="h-12"
        />
        <p className="text-sm text-muted-foreground">
          목록에서 알아보기 쉬운 이름을 써 주세요. 방문자에게는 보이지 않아요.
        </p>
      </div>

      <div className="mt-6 grid gap-2">
        <Label htmlFor="deadline">모집 마감일 (선택)</Label>
        <Input
          id="deadline"
          type="date"
          value={deadline}
          onChange={(event) => setTypedDeadline(event.target.value)}
          className="h-12"
        />
        {selected?.deadline && selected.deadline !== deadline && (
          <p role="status" className="font-bold text-warning">
            신청 페이지에는 {formatDay(selected.deadline)}까지라고 적혀 있어요.
          </p>
        )}
      </div>

      <div className="mt-8 grid gap-2">
        {!selected && (
          <p className="text-center text-sm text-muted-foreground">
            신청 페이지를 먼저 올려 주세요.
          </p>
        )}
        <Button
          type="submit"
          disabled={!selected || pending !== null}
          className="h-12 w-full text-base"
        >
          {pending === "save" ? "저장하는 중…" : "다음"}
        </Button>
      </div>
    </form>
  );
}
