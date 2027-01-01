"use client";

import { useState } from "react";
import { CopyPrompt } from "@/components/copy-prompt";
import { BLANKS, buildCreatePrompt, INITIAL_ANSWERS, PROMPT_END, PROMPT_START } from "@/lib/prompt";
import { AiExamples } from "./ai-examples";

const DATES = [
  { key: "startDate", label: "시작일", suffix: "부터" },
  { key: "deadline", label: "마감일", suffix: "까지" },
] as const;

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
          <label key={key} className="grid grid-cols-[5.25rem_minmax(0,1fr)] items-center gap-2">
            <span className="font-bold">{label}</span>
            <textarea
              rows={1}
              value={answers[key]}
              onChange={(event) => setAnswers({ ...answers, [key]: event.target.value })}
              placeholder={placeholder}
              maxLength={500}
              className="field-sizing-content min-h-11 w-full resize-none rounded-lg border border-primary bg-secondary px-3 py-2 text-base font-bold text-secondary-foreground placeholder:font-normal placeholder:text-muted-foreground"
            />
          </label>
        ))}
        <div className="grid grid-cols-[5.25rem_minmax(0,1fr)] gap-2">
          <span className="pt-2.5 font-bold">모집 기간</span>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {DATES.map(({ key, label, suffix }) => (
              <label key={key} className="flex items-center gap-2">
                <input
                  type="date"
                  aria-label={label}
                  value={answers[key]}
                  onChange={(event) => setAnswers({ ...answers, [key]: event.target.value })}
                  className="h-11 min-w-0 flex-1 rounded-lg border border-primary bg-secondary px-3 text-base font-bold text-secondary-foreground"
                />
                {suffix}
              </label>
            ))}
          </div>
        </div>
      </div>
      <p className="mt-4 whitespace-pre-wrap text-muted-foreground">{PROMPT_END}</p>
      {/* 요청문이 길어도 복사 버튼이 늘 보이게 한다. */}
      <div className="sticky bottom-0 -mx-4 mt-4 -mb-4 rounded-b-2xl border-t bg-background p-4">
        <CopyPrompt text={buildCreatePrompt(answers)} promptShown />
      </div>
    </div>
  );
}
