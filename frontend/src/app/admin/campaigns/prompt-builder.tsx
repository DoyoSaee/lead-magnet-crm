"use client";

import { useState } from "react";
import { CopyPrompt } from "@/components/copy-prompt";
import { BLANKS, buildCreatePrompt, INITIAL_ANSWERS, PROMPT_END, PROMPT_START } from "@/lib/prompt";
import { AiExamples } from "./ai-examples";

/** AI 요청문을 그대로 보여주고, 그 안의 빈칸만 채워서 복사하게 한다. */
export function PromptBuilder() {
  const [answers, setAnswers] = useState(INITIAL_ANSWERS);

  return (
    <div className="text-sm/6 [overflow-wrap:anywhere]">
      <div className="flex items-start justify-between gap-3">
        <p className="whitespace-pre-wrap">{PROMPT_START}</p>
        <AiExamples />
      </div>
      <div className="mt-2 grid gap-2">
        {BLANKS.map(({ key, label, placeholder }) => (
          <label key={key} className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span>- {label}:</span>
            <textarea
              rows={1}
              value={answers[key]}
              onChange={(event) => setAnswers({ ...answers, [key]: event.target.value })}
              placeholder={placeholder}
              maxLength={500}
              className="field-sizing-content min-h-11 min-w-48 flex-1 resize-none rounded-lg border border-primary bg-secondary px-3 py-2 text-base font-bold text-secondary-foreground placeholder:font-normal placeholder:text-muted-foreground"
            />
          </label>
        ))}
      </div>
      <p className="mt-4 whitespace-pre-wrap text-muted-foreground">{PROMPT_END}</p>
      {/* 요청문이 길어도 복사 버튼이 늘 보이게 한다. */}
      <div className="sticky bottom-0 -mx-4 mt-4 -mb-4 rounded-b-2xl border-t bg-background p-4">
        <CopyPrompt text={buildCreatePrompt(answers)} promptShown />
      </div>
    </div>
  );
}
