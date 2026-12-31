"use client";

import { Check, Link2, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CopyPrompt } from "@/components/copy-prompt";
import { FormFrame } from "@/components/form-frame";
import { Button, buttonVariants } from "@/components/ui/button";
import { callApi, messageOf } from "@/lib/api-client";
import type { Campaign, SubmittedValues } from "@/lib/campaign";
import { formatDay, lastDayOf } from "@/lib/format";
import { buildFixPrompt } from "@/lib/prompt";
import { cn } from "@/lib/utils";
import { StepTitle } from "../flow-header";

const NO_RESPONSE_FIX = buildFixPrompt([
  {
    code: "NO_RESPONSE",
    message: "",
    fix: '신청 버튼은 <form> 안의 <button type="submit">으로 만들고, 버튼을 눌렀을 때 신청을 직접 보내거나 완료 화면을 띄우는 JavaScript는 없애줘.',
  },
]);

/** 이 시간 안에 신청이 들어오지 않으면 운영자가 직접 신청해 보게 한다. */
const CHECK_TIMEOUT = 8000;

/** 2단계: 앱이 예시 값으로 신청해 보고, 성공하면 공개하게 한다. */
export function TestStep({ campaign }: { campaign: Campaign }) {
  const router = useRouter();
  const { id } = campaign;
  const [mode, setMode] = useState<"checking" | "manual" | "passed">("checking");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const received = useRef(false);

  // 자동으로 확인하지 못했어도 전에 직접 성공했으면 다시 시키지 않는다.
  const giveUp = useCallback(
    () => setMode(campaign.testedAt ? "passed" : "manual"),
    [campaign.testedAt],
  );

  useEffect(() => {
    if (mode !== "checking") return;
    const timer = setTimeout(() => !received.current && giveUp(), CHECK_TIMEOUT);
    return () => clearTimeout(timer);
  }, [mode, giveUp]);

  const submitTest = useCallback(
    (values: SubmittedValues) =>
      callApi(`/campaigns/${id}/test-submission`, "POST", { values }).then(() => {
        setMode("passed");
        window.scrollTo({ top: 0 });
      }),
    [id],
  );

  const handleCheck = useCallback(
    (values: SubmittedValues) => {
      if (received.current) return;
      received.current = true;
      submitTest(values).catch(giveUp);
    },
    [submitTest, giveUp],
  );

  const handleTest = useCallback(
    (values: SubmittedValues) => {
      setError("");
      submitTest(values).catch((reason) => setError(messageOf(reason)));
    },
    [submitTest],
  );

  async function handlePublish() {
    setPending(true);
    setError("");
    try {
      await callApi(`/campaigns/${id}/publish`, "POST");
      router.push(`/admin/campaigns/${id}/links?published=1`);
    } catch (reason) {
      setError(messageOf(reason));
      setPending(false);
    }
  }

  if (mode === "checking") {
    return (
      <div className="relative">
        <div role="status" className="grid justify-items-center gap-4 py-24">
          <LoaderCircle className="size-10 animate-spin text-primary" aria-hidden />
          <p className="font-bold">신청이 잘 들어오는지 확인하고 있어요</p>
        </div>
        <FormFrame
          src={`/api/campaigns/${id}/preview?autofill=true`}
          onSubmit={handleCheck}
          hidden
          className="pointer-events-none absolute inset-0 size-full opacity-0"
        />
      </div>
    );
  }

  if (mode === "manual") {
    return (
      <div>
        <StepTitle title="직접 신청해 보세요">
          방문자가 볼 화면이에요. 여기서 한 신청은 명단과 성과에 남지 않아요.
        </StepTitle>
        {error && (
          <div
            role="alert"
            className="sticky top-2 z-10 mt-4 rounded-xl border border-destructive bg-background p-4 text-sm font-bold text-destructive shadow-lg"
          >
            <p>{error}</p>
            <Link
              href={`/admin/campaigns/${id}?step=contact`}
              className="mt-2 inline-block underline"
            >
              제대로 적었는데도 안 되면 연락처 칸 다시 고르기
            </Link>
          </div>
        )}
        <FormFrame
          src={`/api/campaigns/${id}/preview`}
          onSubmit={handleTest}
          className="mt-4 h-[75dvh] min-h-96 w-full rounded-2xl border bg-white"
        />
        <details className="mt-4 rounded-2xl bg-muted p-4">
          <summary className="cursor-pointer font-bold">신청을 눌러도 반응이 없나요?</summary>
          <p className="mt-3 mb-3 text-sm text-muted-foreground">
            페이지를 고쳐야 해요. 만든 AI에 이 요청문을 붙여 넣고, 새로 받은 파일을 올려 주세요.
          </p>
          <CopyPrompt text={NO_RESPONSE_FIX} />
        </details>
      </div>
    );
  }

  return (
    <div>
      <div role="status" className="mt-6 text-center">
        <span className="mx-auto grid size-16 place-content-center rounded-full bg-success-soft text-success">
          <Check className="size-9" strokeWidth={3} aria-hidden />
        </span>
        <h1 className="mt-4 text-[1.625rem] leading-tight font-extrabold tracking-tight">
          공개할 준비가 됐어요
        </h1>
      </div>
      <dl className="mt-6 grid gap-5 rounded-2xl bg-muted p-5">
        <div>
          <dt className="flex items-center justify-between gap-4">
            신청자에게 받는 정보
            <Link
              href={`/admin/campaigns/${id}?step=page`}
              className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4")}
            >
              직접 수정
            </Link>
          </dt>
          <dd className="mt-2">
            <ul className="grid gap-1 text-lg font-bold [overflow-wrap:anywhere]">
              {campaign.mapping.map(({ key }) => (
                <li key={key}>
                  {campaign.htmlFile.fields.find((field) => field.key === key)?.label}
                </li>
              ))}
            </ul>
          </dd>
        </div>
        {campaign.closedAt && (
          <div>
            <dt>모집 마감일</dt>
            <dd className="mt-2 text-lg font-bold">{formatDay(lastDayOf(campaign.closedAt))}</dd>
          </div>
        )}
      </dl>
      <p className="mt-6 text-center font-bold">공개한 뒤에는 페이지를 바꿀 수 없어요.</p>
      {error && (
        <p role="alert" className="mt-4 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <Button
        type="button"
        disabled={pending}
        className="mt-4 h-14 w-full text-lg"
        onClick={handlePublish}
      >
        {pending ? "공개하는 중…" : "공개하고 링크 만들기"}
        <Link2 className="size-5" aria-hidden />
      </Button>
    </div>
  );
}
