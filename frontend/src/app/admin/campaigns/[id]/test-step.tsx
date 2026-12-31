"use client";

import { Check, Link2, RotateCcw } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { FormFrame } from "@/components/form-frame";
import { Button, buttonVariants } from "@/components/ui/button";
import { callApi, messageOf } from "@/lib/api-client";
import type { Campaign, SubmittedValues, TestResult } from "@/lib/campaign";
import { formatPhone } from "@/lib/format";
import { cn } from "@/lib/utils";
import { StepTitle } from "../flow-header";

/** 2단계: 방문자처럼 신청해 보고 공개한다. */
export function TestStep({ campaign }: { campaign: Campaign }) {
  const router = useRouter();
  const { id } = campaign;
  const [passed, setPassed] = useState(campaign.testedAt !== null);
  const [result, setResult] = useState<TestResult | null>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const handleTest = useCallback(
    async (values: SubmittedValues) => {
      setError("");
      try {
        setResult(
          await callApi<TestResult>(`/campaigns/${id}/test-submission`, "POST", { values }),
        );
        setPassed(true);
        window.scrollTo({ top: 0 });
      } catch (reason) {
        setError(messageOf(reason));
      }
    },
    [id],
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

  if (!passed) {
    return (
      <div>
        <StepTitle title="직접 신청해 보세요">
          방문자가 볼 화면이에요. 테스트 신청은 명단과 성과에 남지 않아요.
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
      </div>
    );
  }

  return (
    <div>
      <div role="status" className="mt-8 text-center">
        <span className="mx-auto grid size-14 place-content-center rounded-full bg-success-soft text-success">
          <Check className="size-7" strokeWidth={2.5} aria-hidden />
        </span>
        <h1 className="mt-4 text-[1.375rem] font-bold tracking-tight">테스트에 성공했어요</h1>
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
            setPassed(false);
            setResult(null);
            setError("");
          }}
        >
          <RotateCcw aria-hidden /> 다시 테스트하기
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
