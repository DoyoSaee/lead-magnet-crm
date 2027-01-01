"use client";

import { ChevronDown, Minus, Plus, Undo2 } from "lucide-react";
import { type ReactNode, useState } from "react";
import { Choice } from "@/components/choice";
import { CopyPrompt } from "@/components/copy-prompt";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type Answer, buildEditPrompt, type EditRequest } from "@/lib/edit-request";
import type { HtmlField, HtmlFile } from "@/lib/html-file";
import { type Period, samePeriod } from "@/lib/period";
import { cn } from "@/lib/utils";

const ANSWERS: Record<Answer, string> = {
  TEXT: "직접 적기",
  DATE: "날짜",
  ONE: "하나 고르기",
  MANY: "여러 개 고르기",
};

const TEXTAREA =
  "field-sizing-content min-h-24 w-full resize-none rounded-lg border border-input bg-background px-3 py-2 text-base";

/** 아직 다 채우지 않았을 수도 있는 새 질문 */
type NewQuestion = {
  id: number;
  label: string;
  answer: Answer;
  choices: string;
  required: boolean;
};

const isPicking = ({ answer }: NewQuestion) => answer === "ONE" || answer === "MANY";
// 여러 개 고르기는 칸마다 필수가 되어 버려서 꼭 답하게 할 수 없다.
const isRequired = ({ answer, required }: NewQuestion) => required && answer !== "MANY";
const choicesOf = ({ choices }: NewQuestion) =>
  choices
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
const isBlank = ({ label, choices }: NewQuestion) => !label.trim() && !choices.trim();

function problemOf(question: NewQuestion): string | null {
  if (!question.label.trim()) return "질문을 적어 주세요";
  if (isPicking(question) && choicesOf(question).length < 2) return "선택지를 2개 이상 적어 주세요";
  return null;
}

/** 지금 받는 질문 목록에서 바로 더하고 빼면, AI에 붙여 넣을 요청문 하나로 묶는다. */
export function RequestBuilder({
  page,
  html,
  period,
  questions,
  removable,
  onCopy,
}: {
  page: HtmlFile;
  /** 너무 길어서 요청문에 넣지 못하면 null */
  html: string | null;
  period: Period;
  questions: HtmlField[];
  /** 뺄 수 있는 질문의 키 */
  removable: string[];
  onCopy: (requests: EditRequest[], prompt: string) => void;
}) {
  const [removed, setRemoved] = useState<string[]>([]);
  const [added, setAdded] = useState<NewQuestion[]>([]);
  const [openId, setOpenId] = useState<number | null>(null);
  const [style, setStyle] = useState("");

  const filled = added.filter((question) => !isBlank(question));
  const requests: EditRequest[] = [
    ...filled.map((question) => ({
      kind: "ADD" as const,
      label: question.label,
      answer: question.answer,
      choices: choicesOf(question),
      required: isRequired(question),
    })),
    ...removed.map((key) => ({ kind: "REMOVE" as const, key })),
    ...(style.trim() ? [{ kind: "STYLE" as const, text: style }] : []),
  ];
  // 모집 기간만 바꿔도 페이지에 적힌 날짜를 고쳐야 한다.
  const ready =
    filled.every((question) => !problemOf(question)) &&
    (requests.length > 0 || !samePeriod(page, period));
  const prompt = buildEditPrompt({ page, requests, period, html });

  /** 쓰던 질문은 접고 새 질문만 펼친다. 비워 둔 질문은 버린다. */
  function handleAdd() {
    const id = Math.max(0, ...added.map((question) => question.id)) + 1;
    setAdded([...filled, { id, label: "", answer: "TEXT", choices: "", required: true }]);
    setOpenId(id);
  }

  return (
    <div className="grid gap-6">
      <section aria-label="질문">
        <ul className="divide-y">
          {questions.map(({ key, label }) => {
            const gone = removed.includes(key);
            return (
              <li key={key} className="flex min-h-14 items-center gap-2 py-1.5">
                <span
                  className={cn(
                    "min-w-0 flex-1 font-bold [overflow-wrap:anywhere]",
                    gone && "text-muted-foreground line-through",
                  )}
                >
                  {label}
                </span>
                {removable.includes(key) && (
                  <RowButton
                    label={gone ? `${label} 되돌리기` : `${label} 빼기`}
                    onClick={() =>
                      setRemoved(gone ? removed.filter((item) => item !== key) : [...removed, key])
                    }
                  >
                    {gone ? <Undo2 aria-hidden /> : <Minus aria-hidden />}
                  </RowButton>
                )}
              </li>
            );
          })}
          {added.map((question) => (
            <AddedQuestion
              key={question.id}
              question={question}
              open={openId === question.id}
              onToggle={() => setOpenId(openId === question.id ? null : question.id)}
              onChange={(change) =>
                setAdded(
                  added.map((item) => (item.id === question.id ? { ...item, ...change } : item)),
                )
              }
              onRemove={() => setAdded(added.filter(({ id }) => id !== question.id))}
            />
          ))}
        </ul>
        <Button
          type="button"
          variant="secondary"
          className="mt-3 h-12 w-full text-base"
          onClick={handleAdd}
        >
          <Plus className="size-5" aria-hidden /> 질문 추가
        </Button>
      </section>

      <div className="grid gap-2">
        <Label htmlFor="style" className="text-base font-bold">
          글·디자인
        </Label>
        <textarea
          id="style"
          value={style}
          onChange={(event) => setStyle(event.target.value)}
          placeholder="예: 제목을 '설날 맞이 무료 나눔'으로 바꾸고 배경을 연한 하늘색으로 해줘"
          maxLength={1000}
          className={TEXTAREA}
        />
      </div>

      {ready ? (
        <div className="grid gap-3">
          {html === null && (
            <p className="font-bold text-warning">
              페이지가 길어서 요청문에 넣지 못했어요. 지금 쓰는 HTML 파일도 함께 첨부해 주세요.
            </p>
          )}
          <CopyPrompt text={prompt} onCopy={() => onCopy(requests, prompt)} />
        </div>
      ) : (
        <Button type="button" variant="outline" disabled className="h-12 text-base">
          요청문 복사
        </Button>
      )}
    </div>
  );
}

function RowButton({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <Button
      type="button"
      variant="outline"
      aria-label={label}
      className="size-11 [&_svg]:size-5"
      onClick={onClick}
    >
      {children}
    </Button>
  );
}

/** 새로 추가한 질문. 접으면 한 줄로 요약하고, 펼치면 고친다. */
function AddedQuestion({
  question,
  open,
  onToggle,
  onChange,
  onRemove,
}: {
  question: NewQuestion;
  open: boolean;
  onToggle: () => void;
  onChange: (change: Partial<NewQuestion>) => void;
  onRemove: () => void;
}) {
  const { id, label, answer, choices, required } = question;
  const problem = problemOf(question);
  const name = label.trim() || "새 질문";
  return (
    <li className={cn("py-1.5", open && "-mx-3 rounded-xl bg-muted px-3")}>
      <div className="flex min-h-11 items-center gap-2">
        <button
          type="button"
          aria-expanded={open}
          onClick={onToggle}
          className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left"
        >
          <Plus className="size-4 shrink-0 text-primary" strokeWidth={3} aria-hidden />
          <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
            <span className="font-bold text-primary">{open ? "새 질문" : name}</span>
            {!open && (
              <span className={cn("ml-2 text-sm", problem && "font-bold text-destructive")}>
                {problem ?? `${ANSWERS[answer]}${isRequired(question) ? ", 필수" : ""}`}
              </span>
            )}
          </span>
          <ChevronDown className={cn("size-5 shrink-0", open && "rotate-180")} aria-hidden />
        </button>
        <RowButton label={`${name} 빼기`} onClick={onRemove}>
          <Minus aria-hidden />
        </RowButton>
      </div>

      {open && (
        <div className="mt-2 mb-3 grid gap-4">
          <Input
            aria-label="추가할 질문"
            value={label}
            onChange={(event) => onChange({ label: event.target.value })}
            placeholder="예: 생년월일"
            maxLength={100}
            autoFocus
            className="h-12 bg-background"
          />
          <fieldset>
            <legend className="text-sm font-medium">답하는 방법</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {(Object.keys(ANSWERS) as Answer[]).map((value) => (
                <Choice
                  key={value}
                  name={`answer-${id}`}
                  label={ANSWERS[value]}
                  checked={answer === value}
                  onChange={() => onChange({ answer: value })}
                />
              ))}
            </div>
          </fieldset>
          {isPicking(question) && (
            <div className="grid gap-2">
              <Label htmlFor={`choices-${id}`}>선택지 (한 줄에 하나씩, 2개 이상)</Label>
              <textarea
                id={`choices-${id}`}
                value={choices}
                onChange={(event) => onChange({ choices: event.target.value })}
                placeholder={"10대\n20대\n30대"}
                maxLength={1000}
                className={TEXTAREA}
              />
            </div>
          )}
          {answer !== "MANY" && (
            <label className="flex min-h-11 cursor-pointer items-center gap-3 font-bold">
              <input
                type="checkbox"
                checked={required}
                onChange={(event) => onChange({ required: event.target.checked })}
                className="size-5 accent-primary"
              />
              꼭 답해야 신청할 수 있어요
            </label>
          )}
        </div>
      )}
    </li>
  );
}
