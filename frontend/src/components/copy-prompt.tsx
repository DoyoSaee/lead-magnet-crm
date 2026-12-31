"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

/** AI에 붙여 넣을 요청문과 복사 버튼 */
export function CopyPrompt({
  text,
  disabledReason,
}: {
  text: string;
  /** 있으면 복사를 막고 이유를 보여준다. */
  disabledReason?: string | null;
}) {
  const [result, setResult] = useState<{ text: string; ok: boolean } | null>(null);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setResult({ text, ok: true });
    } catch {
      setResult({ text, ok: false });
    }
  }

  // 복사한 뒤 내용이 바뀌면 이전 결과를 보여주지 않는다.
  const current = result?.text === text ? result : null;
  const message =
    disabledReason ??
    (current &&
      (current.ok
        ? "복사했어요. AI에 붙여 넣어 주세요."
        : "복사하지 못했어요. 아래 글을 길게 눌러 직접 복사해 주세요."));

  return (
    <div className="grid gap-2">
      <Button
        type="button"
        variant="outline"
        disabled={Boolean(disabledReason)}
        className="h-12 w-full border-input text-base"
        onClick={handleCopy}
      >
        {current?.ok ? "✓ 복사했어요" : "요청문 복사"}
      </Button>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {message}
      </p>
      <details open={current?.ok === false || undefined}>
        <summary className="cursor-pointer py-2 text-sm text-muted-foreground">
          요청문 전체 보기
        </summary>
        <pre className="max-h-72 overflow-y-auto rounded-xl bg-muted p-4 font-sans text-sm break-words whitespace-pre-wrap">
          {text}
        </pre>
      </details>
    </div>
  );
}
