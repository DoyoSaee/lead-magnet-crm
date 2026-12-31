"use client";

import { useState } from "react";
import { CopyPrompt } from "@/components/copy-prompt";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  type Art,
  buildCreatePrompt,
  EXAMPLE_ANSWERS,
  FIELD_CHOICES,
  hasContact,
  INITIAL_ANSWERS,
  MOOD_CHOICES,
  type PromptAnswers,
} from "@/lib/prompt";
import { cn } from "@/lib/utils";
import { AiExamples } from "./ai-examples";

const ART_CHOICES: { value: Art; label: string }[] = [
  { value: "draw", label: "그림 그려 넣기" },
  { value: "photo", label: "사진 주소 넣기" },
  { value: "none", label: "없이" },
];

/** 쉬운 질문에 답하면 AI에 붙여 넣을 요청문을 만들어 준다. */
export function PromptBuilder() {
  const [answers, setAnswers] = useState<PromptAnswers>(INITIAL_ANSWERS);
  const update = (patch: Partial<PromptAnswers>) => setAnswers({ ...answers, ...patch });

  const missing = !answers.topic.trim()
    ? "무엇을 나눠주는지 적으면 복사할 수 있어요."
    : !hasContact(answers)
      ? "휴대폰 번호나 이메일 중 하나는 받아야 신청자에게 연락할 수 있어요."
      : null;

  return (
    <div className="grid gap-6">
      <AiExamples onUse={() => setAnswers(EXAMPLE_ANSWERS)} />

      <div className="grid gap-2">
        <Label htmlFor="topic">무엇을 나눠주나요?</Label>
        <Input
          id="topic"
          value={answers.topic}
          onChange={(event) => update({ topic: event.target.value })}
          placeholder="예: 딸기 홈카페 레시피북 무료 나눔"
          maxLength={200}
          className="h-12"
        />
      </div>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">어떤 정보를 받을까요?</legend>
        <div className="flex flex-wrap gap-2">
          {FIELD_CHOICES.map((field) => (
            <Chip
              key={field}
              selected={answers.fields.includes(field)}
              onClick={() =>
                update({
                  fields: FIELD_CHOICES.filter((choice) =>
                    choice === field
                      ? !answers.fields.includes(field)
                      : answers.fields.includes(choice),
                  ),
                })
              }
            >
              {field}
            </Chip>
          ))}
        </div>
        <Input
          aria-label="더 받을 정보"
          value={answers.extraFields}
          onChange={(event) => update({ extraFields: event.target.value })}
          placeholder="더 받을 정보 (예: 좋아하는 음료)"
          maxLength={200}
          className="h-12"
        />
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-sm font-medium">어떤 느낌이 좋아요?</legend>
        <div className="flex flex-wrap gap-2">
          {MOOD_CHOICES.map((mood) => (
            <Chip key={mood} selected={answers.mood === mood} onClick={() => update({ mood })}>
              {mood}
            </Chip>
          ))}
        </div>
      </fieldset>

      <fieldset className="grid gap-2">
        <legend className="mb-2 text-sm font-medium">그림을 넣을까요?</legend>
        <div className="flex flex-wrap gap-2">
          {ART_CHOICES.map(({ value, label }) => (
            <Chip
              key={value}
              selected={answers.art === value}
              onClick={() => update({ art: value, artDetail: "" })}
            >
              {label}
            </Chip>
          ))}
        </div>
        {answers.art !== "none" && (
          <Input
            aria-label={answers.art === "draw" ? "그릴 것" : "사진 주소"}
            type={answers.art === "photo" ? "url" : "text"}
            value={answers.artDetail}
            onChange={(event) => update({ artDetail: event.target.value })}
            placeholder={
              answers.art === "draw"
                ? "그릴 것 (예: 딸기 음료가 담긴 유리컵)"
                : "https://로 시작하는 주소"
            }
            maxLength={500}
            className="h-12"
          />
        )}
      </fieldset>

      <div className="grid gap-2">
        <Label htmlFor="purpose">받은 정보를 어디에 쓰나요?</Label>
        <Input
          id="purpose"
          value={answers.purpose}
          onChange={(event) => update({ purpose: event.target.value })}
          placeholder="예: 신청 확인과 레시피북 이메일 발송"
          maxLength={200}
          className="h-12"
        />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="retention">받은 정보를 언제까지 보관하나요?</Label>
        <Input
          id="retention"
          value={answers.retention}
          onChange={(event) => update({ retention: event.target.value })}
          placeholder="예: 신청일부터 3개월"
          maxLength={100}
          className="h-12"
        />
        <p className="text-sm text-muted-foreground">
          쓰는 곳과 보관 기간은 개인정보 동의 문구에 들어가요.
        </p>
      </div>

      <div className="rounded-xl bg-muted p-4 text-sm">
        <p className="font-bold">AI에 같이 첨부하면 좋아요</p>
        <ul className="mt-1.5 grid list-disc gap-1 pl-5 text-muted-foreground">
          <li>내가 쓴 홍보 글이나 게시물 캡처</li>
          <li>로고와 브랜드 색</li>
          <li>마음에 드는 페이지 캡처 (분위기만 참고하게 해요)</li>
        </ul>
      </div>

      <CopyPrompt text={buildCreatePrompt(answers)} disabledReason={missing} />
    </div>
  );
}

function Chip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "h-11 rounded-full border border-input px-4 text-sm font-medium focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none",
        selected && "border-foreground bg-foreground font-bold text-background",
      )}
    >
      {children}
    </button>
  );
}
