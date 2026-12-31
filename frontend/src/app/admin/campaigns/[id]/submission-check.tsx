"use client";

import { LoaderCircle } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CopyPrompt } from "@/components/copy-prompt";
import { FormFrame } from "@/components/form-frame";
import { messageOf } from "@/lib/api-client";
import type { SubmittedValues } from "@/lib/campaign";
import { buildFixPrompt } from "@/lib/prompt";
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

/** 앱이 예시 값으로 신청해 보고, 안 되면 운영자가 직접 신청해 보게 한다. */
export function SubmissionCheck({
  previewUrl,
  onSubmit,
  onGiveUp,
  contactHref,
}: {
  previewUrl: string;
  /** 신청한 값이 올바르지 않으면 오류를 던진다. */
  onSubmit: (values: SubmittedValues) => Promise<void>;
  /** 정하면 자동으로 확인하지 못했을 때 직접 신청하게 하는 대신 부른다. */
  onGiveUp?: () => void;
  contactHref?: string;
}) {
  const [manual, setManual] = useState(false);
  const [error, setError] = useState("");
  const received = useRef(false);

  const giveUp = useCallback(() => (onGiveUp ? onGiveUp() : setManual(true)), [onGiveUp]);

  useEffect(() => {
    if (manual) return;
    const timer = setTimeout(() => !received.current && giveUp(), CHECK_TIMEOUT);
    return () => clearTimeout(timer);
  }, [manual, giveUp]);

  const handleCheck = useCallback(
    (values: SubmittedValues) => {
      if (received.current) return;
      received.current = true;
      onSubmit(values).catch((reason) => {
        setError(`예시로 신청해 보니 이런 안내가 나왔어요. ${messageOf(reason)}`);
        giveUp();
      });
    },
    [onSubmit, giveUp],
  );

  const handleTest = useCallback(
    (values: SubmittedValues) => {
      setError("");
      onSubmit(values).catch((reason) => setError(messageOf(reason)));
    },
    [onSubmit],
  );

  if (!manual) {
    return (
      <div className="relative">
        <div role="status" className="grid justify-items-center gap-4 py-24">
          <LoaderCircle className="size-10 animate-spin text-primary" aria-hidden />
          <p className="font-bold">신청이 잘 들어오는지 확인하고 있어요</p>
        </div>
        <FormFrame
          src={`${previewUrl}?autofill=true`}
          onSubmit={handleCheck}
          hidden
          className="pointer-events-none absolute inset-0 size-full opacity-0"
        />
      </div>
    );
  }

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
          {contactHref && (
            <Link href={contactHref} className="mt-2 inline-block underline">
              제대로 적었는데도 안 되면 연락처 칸 다시 고르기
            </Link>
          )}
        </div>
      )}
      <FormFrame
        src={previewUrl}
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
