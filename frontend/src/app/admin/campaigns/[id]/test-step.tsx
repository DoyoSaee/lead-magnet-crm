"use client";

import { Check, Link2, LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { CopyPrompt } from "@/components/copy-prompt";
import { FormFrame } from "@/components/form-frame";
import { Button, buttonVariants } from "@/components/ui/button";
import { callApi, messageOf } from "@/lib/api-client";
import type { Campaign, SubmittedValues, TestResult } from "@/lib/campaign";
import { formatPhone } from "@/lib/format";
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

/** 2단계: 앱이 예시 값으로 신청해 보고, 저장될 내용을 보여준 뒤 공개한다. */
export function TestStep({ campaign }: { campaign: Campaign }) {
  const router = useRouter();
  const { id } = campaign;
  const [mode, setMode] = useState<"checking" | "manual" | "passed">("checking");
  const [result, setResult] = useState<TestResult | null>(null);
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
      callApi<TestResult>(`/campaigns/${id}/test-submission`, "POST", { values }).then((saved) => {
        setResult(saved);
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
              href={`/admin/campaigns/${id}?step=fields`}
              className="mt-2 inline-block underline"
            >
              제대로 적었는데도 안 되면 저장할 칸 바꾸기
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
      <div role="status" className="mt-8 text-center">
        <span className="mx-auto grid size-14 place-content-center rounded-full bg-success-soft text-success">
          <Check className="size-7" strokeWidth={2.5} aria-hidden />
        </span>
        <h1 className="mt-4 text-[1.375rem] font-bold tracking-tight">신청이 잘 들어와요</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">
          {result ? "실제 신청은 이렇게 저장돼요." : "이제 공개할 수 있어요."}
        </p>
      </div>
      {result && <ResultCard campaign={campaign} result={result} />}
      <p className="mt-3 text-center text-sm text-muted-foreground">
        같은 {campaign.dedupField === "EMAIL" ? "이메일로" : "연락처로"} 또 신청하면 첫 신청만
        저장해요.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <Button
          type="button"
          variant="outline"
          disabled={pending}
          className="h-11"
          onClick={() => {
            setMode("manual");
            setResult(null);
            setError("");
          }}
        >
          직접 신청해 보기
        </Button>
        <Link
          href={`/admin/campaigns/${id}?step=fields`}
          className={cn(buttonVariants({ variant: "outline" }), "h-11")}
        >
          저장 내용 바꾸기
        </Link>
      </div>

      <div className="mt-6 rounded-xl bg-muted p-4 text-sm">
        <p className="break-words">
          공개할 페이지 <b>{campaign.htmlFile.name}</b>
        </p>
        <p className="mt-3 font-bold">공개하면 더는 수정할 수 없어요</p>
        <p className="mt-1 text-muted-foreground">
          이름, 신청 페이지, 저장 내용이 고정되고 인스타그램, X, 유튜브, 스레드 링크가 생겨요.
        </p>
      </div>
      {error && (
        <p role="alert" className="mt-4 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <Button
        type="button"
        disabled={pending}
        className="mt-4 h-12 w-full text-base"
        onClick={handlePublish}
      >
        {pending ? "공개하는 중…" : "공개하고 링크 만들기"}
        <Link2 className="size-5" aria-hidden />
      </Button>
    </div>
  );
}

function ResultCard({ campaign, result }: { campaign: Campaign; result: TestResult }) {
  const labelOf = (key: string) =>
    campaign.htmlFile.fields.find((field) => field.key === key)?.label ?? key;
  const rows = [
    ["이름", result.name],
    ["연락처", result.phone && formatPhone(result.phone)],
    ["이메일", result.email],
    ...Object.entries(result.extra).map(([key, value]) => [
      labelOf(key),
      [value].flat().join(", "),
    ]),
  ].filter(([, value]) => value);

  return (
    <div className="mt-6 rounded-2xl border p-5">
      <p className="border-b pb-3 font-bold break-words">{campaign.name}</p>
      <dl className="mt-3 grid gap-3 text-sm">
        {rows.map(([label, value], index) => (
          <div key={index} className="flex justify-between gap-6">
            <dt className="line-clamp-2 min-w-0 text-muted-foreground">{label}</dt>
            <dd className="max-w-[60%] text-right font-bold [overflow-wrap:anywhere]">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
