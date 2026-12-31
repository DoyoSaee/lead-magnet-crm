"use client";

import { Check, Upload, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ChangeEvent, type FormEvent, type ReactNode, useCallback, useState } from "react";
import { CopyPrompt } from "@/components/copy-prompt";
import { PageThumbnail } from "@/components/page-thumbnail";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UploadError } from "@/components/upload-error";
import { WarningBox } from "@/components/warning-box";
import { callApi, messageOf } from "@/lib/api-client";
import type { Campaign, SubmittedValues } from "@/lib/campaign";
import {
  buildRetryPrompt,
  type Check as EditCheck,
  checkEdit,
  type EditRequest,
  questionsOf,
} from "@/lib/edit-request";
import { formatDay, lastDayOf } from "@/lib/format";
import type { HtmlFile } from "@/lib/html-file";
import { type UploadProblem, uploadHtml } from "@/lib/upload-html";
import { cn } from "@/lib/utils";
import { SubmissionCheck } from "../submission-check";
import { RequestBuilder } from "./request-builder";

const CARD = "grid gap-5 rounded-2xl border p-4 sm:p-5";

export function EditForm({ campaign, html }: { campaign: Campaign; html: string | null }) {
  const router = useRouter();
  const { id, htmlFile: before } = campaign;
  const published = campaign.publishedAt !== null;
  const savedDeadline = campaign.closedAt ? lastDayOf(campaign.closedAt) : "";
  const [name, setName] = useState(campaign.name);
  const [deadline, setDeadline] = useState(savedDeadline);
  const [asked, setAsked] = useState<{ requests: EditRequest[]; prompt: string } | null>(null);
  const [uploaded, setUploaded] = useState<{ file: HtmlFile; checks: EditCheck[] } | null>(null);
  const [problem, setProblem] = useState<UploadProblem | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState<"file" | "save" | null>(null);
  const [checking, setChecking] = useState(false);

  const page = uploaded?.file ?? before;
  const failed = uploaded?.checks.some(({ ok }) => !ok) ?? false;
  // 연락할 방법이 없어지면 안 되므로 연락처는 뺄 수 없다. 공개한 뒤에는 어떤 질문도 뺄 수 없다.
  const contact = campaign.mapping.find(({ target }) => target === campaign.dedupField)?.key;
  const questions = questionsOf(before);
  const removable = published
    ? []
    : questions.map(({ key }) => key).filter((key) => key !== contact);

  const finish = useCallback(() => {
    router.push(published ? `/admin/campaigns/${id}` : `/admin/campaigns/${id}?step=test`);
    router.refresh();
  }, [router, id, published]);

  const applyPage = useCallback(
    (values: SubmittedValues) =>
      callApi<void>(`/campaigns/${id}/page`, "PUT", { htmlFileId: page.id, values }).then(finish),
    [id, page.id, finish],
  );

  async function handleUpload(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setPending("file");
    setProblem(null);
    setUploaded(null);
    const result = await uploadHtml(file);
    if ("id" in result) {
      setUploaded({ file: result, checks: checkEdit(before, result, asked?.requests ?? []) });
    } else setProblem(result);
    // 고친 파일의 이름이 같아도 다시 고를 수 있게 비운다.
    input.value = "";
    setPending(null);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setPending("save");
    setError("");
    try {
      await callApi(`/campaigns/${id}`, "PUT", {
        name: name.trim(),
        // 공개한 페이지는 신청이 되는지 확인한 뒤에 바꾼다.
        htmlFileId: published ? before.id : page.id,
        ...(deadline !== savedDeadline && { deadline: deadline || null }),
      });
      if (published && uploaded) setChecking(true);
      else finish();
    } catch (reason) {
      setError(messageOf(reason));
      setPending(null);
    }
  }

  if (checking) {
    return (
      <SubmissionCheck previewUrl={`/api/html-files/${page.id}/preview`} onSubmit={applyPage} />
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <h1 className="text-[1.625rem] leading-tight font-extrabold tracking-tight">캠페인 수정</h1>

      <div className={cn(CARD, "mt-6")}>
        <div className="grid gap-2">
          <Label htmlFor="name">캠페인 이름</Label>
          <Input
            id="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            maxLength={100}
            required
            className="h-12"
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="deadline">모집 마감일 (선택)</Label>
          <Input
            id="deadline"
            type="date"
            value={deadline}
            onChange={(event) => setDeadline(event.target.value)}
            className="h-12"
          />
          {page.deadline && page.deadline !== deadline && (
            <p role="status" className="font-bold text-warning">
              신청 페이지에는 {formatDay(page.deadline)}까지라고 적혀 있어요. 아래 요청문에 바꿔
              달라고 넣어 둘게요.
            </p>
          )}
        </div>
      </div>

      <section className="mt-10">
        <h2 className="text-xl font-bold">신청 페이지 고치기</h2>
        <p className="mt-2">
          질문이나 글을 바꾸려면 AI에게 파일을 새로 받아야 해요. 부탁할 글은 앱이 만들어 드려요.
        </p>
        {published && (
          <p className="mt-2">
            이미 받고 있는 질문은 빼거나 바꿀 수 없어요. 크게 바꾸려면 새 캠페인을 만들어 주세요.
          </p>
        )}

        <Step number={1} title="무엇을 고칠까요?">
          <RequestBuilder
            page={before}
            html={html}
            deadline={deadline || null}
            questions={questions}
            removable={removable}
            onCopy={(requests, prompt) => setAsked({ requests, prompt })}
          />
        </Step>

        <Step number={2} title="AI가 준 파일을 올려 주세요">
          <label className="flex min-h-24 cursor-pointer items-center justify-center gap-4 rounded-2xl border border-dashed border-primary bg-secondary/40 p-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring hover:bg-secondary">
            <input
              type="file"
              accept=".html,.htm,text/html"
              disabled={pending !== null}
              onChange={handleUpload}
              className="sr-only"
            />
            {uploaded && (
              <PageThumbnail
                key={page.id}
                src={`/api/html-files/${page.id}/preview`}
                scale={0.2}
                className="h-24 w-18 shrink-0"
              />
            )}
            <span className="flex items-center gap-2 font-bold text-primary">
              <Upload className="size-5" aria-hidden />
              {pending === "file"
                ? "확인하고 있어요…"
                : uploaded
                  ? "다른 파일로 바꾸기"
                  : "고친 파일 올리기"}
            </span>
          </label>
          {problem && <UploadError problem={problem} />}
          {uploaded && (
            <div role="status" className="grid gap-4">
              <ul className="grid gap-2 font-bold">
                {uploaded.checks.map(({ ok, text }) => (
                  <li
                    key={text}
                    className={`flex gap-2 ${ok ? "text-success" : "text-destructive"}`}
                  >
                    {ok ? (
                      <Check className="mt-0.5 size-5 shrink-0" aria-label="확인" />
                    ) : (
                      <X className="mt-0.5 size-5 shrink-0" aria-label="문제" />
                    )}
                    {text}
                  </li>
                ))}
              </ul>
              {failed && asked && (
                <CopyPrompt
                  text={buildRetryPrompt(uploaded.checks, asked.prompt)}
                  label="다시 부탁할 요청문 복사"
                />
              )}
              {uploaded.file.warnings.length > 0 && <WarningBox issues={uploaded.file.warnings} />}
            </div>
          )}
        </Step>
      </section>

      {error && (
        <p role="alert" className="mt-6 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <Button
        type="submit"
        disabled={pending !== null || (published && failed)}
        className="mt-6 h-14 w-full text-lg"
      >
        {pending === "save" ? "저장하는 중…" : "저장하기"}
      </Button>
    </form>
  );
}

function Step({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <div className={cn(CARD, "mt-4")}>
      <h3 className="flex items-center gap-2.5 text-lg font-bold">
        <span className="grid size-7 place-content-center rounded-full bg-primary text-sm text-primary-foreground">
          {number}
        </span>
        {title}
      </h3>
      {children}
    </div>
  );
}
