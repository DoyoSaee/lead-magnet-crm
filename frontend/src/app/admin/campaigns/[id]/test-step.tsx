"use client";

import { Check, Link2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { callApi, messageOf } from "@/lib/api-client";
import type { Campaign, SubmittedValues } from "@/lib/campaign";
import { formatDay, lastDayOf } from "@/lib/format";
import { cn } from "@/lib/utils";
import { SubmissionCheck } from "./submission-check";

/** 2단계: 신청이 되는지 확인하고, 성공하면 공개하게 한다. */
export function TestStep({ campaign }: { campaign: Campaign }) {
  const router = useRouter();
  const { id } = campaign;
  const [passed, setPassed] = useState(false);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const pass = useCallback(() => {
    setPassed(true);
    window.scrollTo({ top: 0 });
  }, []);
  const submitTest = useCallback(
    (values: SubmittedValues) =>
      callApi<void>(`/campaigns/${id}/test-submission`, "POST", { values }).then(pass),
    [id, pass],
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
      <SubmissionCheck
        previewUrl={`/api/campaigns/${id}/preview`}
        onSubmit={submitTest}
        // 자동으로 확인하지 못했어도 전에 직접 성공했으면 다시 시키지 않는다.
        onGiveUp={campaign.testedAt ? pass : undefined}
        contactHref={`/admin/campaigns/${id}?step=contact`}
      />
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
          <dt>신청자에게 받는 정보</dt>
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
      {error && (
        <p role="alert" className="mt-4 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <Link
        href={`/admin/campaigns/${id}/edit`}
        className={cn(buttonVariants({ variant: "outline" }), "mt-6 h-12 w-full text-base")}
      >
        질문·글·마감일 수정하기
      </Link>
      <Button
        type="button"
        disabled={pending}
        className="mt-3 h-14 w-full text-lg"
        onClick={handlePublish}
      >
        {pending ? "공개하는 중…" : "공개하고 링크 만들기"}
        <Link2 className="size-5" aria-hidden />
      </Button>
    </div>
  );
}
