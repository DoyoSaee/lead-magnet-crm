"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

/** AI에 붙여 넣을 요청문과 복사 버튼 */
export function CopyPrompt({ text }: { text: string }) {
  const [message, setMessage] = useState("");

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(text);
      setMessage("복사했습니다. AI에 붙여 넣어 주세요.");
    } catch {
      setMessage("복사하지 못했습니다. 글을 길게 눌러 직접 복사해 주세요.");
    }
  }

  return (
    <div className="grid gap-2">
      <pre className="max-h-64 overflow-y-auto rounded-lg bg-muted p-3 font-sans text-sm whitespace-pre-wrap">
        {text}
      </pre>
      <Button type="button" variant="outline" className="h-11 w-full sm:w-fit" onClick={handleCopy}>
        요청문 복사
      </Button>
      <p role="status" className="text-sm text-muted-foreground empty:hidden">
        {message}
      </p>
    </div>
  );
}
