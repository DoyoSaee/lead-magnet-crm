"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** AI에 붙여 넣을 요청문과 복사 버튼 */
export function CopyPrompt({
  text,
  label = "요청문 복사",
  promptShown = false,
  onCopy,
}: {
  text: string;
  label?: string;
  /** 요청문이 이미 화면에 보이면 전체 보기를 숨긴다. 복사에 실패하면 다시 보여준다. */
  promptShown?: boolean;
  onCopy?: () => void;
}) {
  const [result, setResult] = useState<{ text: string; ok: boolean } | null>(null);

  async function handleCopy() {
    // 복사에 실패해도 직접 복사할 수 있으므로 먼저 알린다.
    onCopy?.();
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
    current &&
    (current.ok
      ? "복사했어요. AI에 붙여 넣고, 받은 파일을 올려 주세요."
      : "복사하지 못했어요. 아래 글을 길게 눌러 직접 복사해 주세요.");

  return (
    <div className="grid gap-2">
      <Button
        type="button"
        variant={promptShown ? "default" : "outline"}
        className={cn("h-12 w-full text-base", !promptShown && "border-input")}
        onClick={handleCopy}
      >
        {current?.ok ? "✓ 복사했어요" : label}
      </Button>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {message}
      </p>
      {(!promptShown || current?.ok === false) && (
        <details open={current?.ok === false || undefined}>
          <summary className="cursor-pointer py-2 text-sm text-muted-foreground">
            요청문 전체 보기
          </summary>
          <pre className="max-h-72 overflow-y-auto rounded-xl bg-muted p-4 font-sans text-sm break-words whitespace-pre-wrap">
            {text}
          </pre>
        </details>
      )}
    </div>
  );
}
