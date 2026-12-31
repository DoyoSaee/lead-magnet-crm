"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { Choice } from "@/components/choice";
import { CopyPrompt } from "@/components/copy-prompt";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { type Answer, buildEditPrompt, type EditRequest } from "@/lib/edit-request";
import type { HtmlField, HtmlFile } from "@/lib/html-file";

const ANSWERS: { value: Answer; label: string }[] = [
  { value: "TEXT", label: "직접 적기" },
  { value: "DATE", label: "날짜" },
  { value: "ONE", label: "하나 고르기" },
  { value: "MANY", label: "여러 개 고르기" },
];

const TEXTAREA =
  "field-sizing-content min-h-24 w-full resize-none rounded-lg border border-input px-3 py-2 text-base";

/** 아직 다 채우지 않았을 수도 있는 고칠 것 한 줄 */
type Draft = {
  id: number;
  kind: EditRequest["kind"];
  label: string;
  answer: Answer;
  choices: string;
  required: boolean;
  key: string;
  text: string;
};

const newDraft = (id: number): Draft => ({
  id,
  kind: "ADD",
  label: "",
  answer: "TEXT",
  choices: "",
  required: true,
  key: "",
  text: "",
});

const isPicking = ({ answer }: Draft) => answer === "ONE" || answer === "MANY";

/** 다 채웠으면 부탁할 내용, 비어 있으면 null, 쓰다 말았으면 "UNFINISHED" */
function readDraft(draft: Draft): EditRequest | null | "UNFINISHED" {
  const { kind, key, text, label, answer } = draft;
  if (kind === "REMOVE") return key ? { kind, key } : null;
  if (kind === "STYLE") return text.trim() ? { kind, text } : null;
  if (!label.trim()) return null;
  const choices = draft.choices
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  if (isPicking(draft) && choices.length < 2) return "UNFINISHED";
  // 여러 개 고르기는 칸마다 필수가 되어 버려서 꼭 답하게 할 수 없다.
  return { kind, label, answer, choices, required: draft.required && answer !== "MANY" };
}

/** 고칠 것을 골라서 채우면 AI에 붙여 넣을 요청문 하나로 묶는다. */
export function RequestBuilder({
  page,
  html,
  deadline,
  removable,
  onCopy,
}: {
  page: HtmlFile;
  /** 너무 길어서 요청문에 넣지 못하면 null */
  html: string | null;
  deadline: string | null;
  removable: HtmlField[];
  onCopy: (requests: EditRequest[], prompt: string) => void;
}) {
  const [drafts, setDrafts] = useState([newDraft(1)]);

  const read = drafts.map(readDraft);
  const requests = read.filter((item) => item !== null && item !== "UNFINISHED");
  // 마감일만 바꿔도 페이지에 적힌 날짜를 고쳐야 한다.
  const ready = !read.includes("UNFINISHED") && (requests.length > 0 || page.deadline !== deadline);
  const prompt = buildEditPrompt({ page, requests, deadline, html });

  const update = (id: number, change: Partial<Draft>) =>
    setDrafts(drafts.map((draft) => (draft.id === id ? { ...draft, ...change } : draft)));

  return (
    <div className="grid gap-6">
      {drafts.map((draft, index) => (
        <section
          key={draft.id}
          aria-label={`고칠 것 ${index + 1}`}
          className="grid gap-5 not-first:border-t not-first:pt-6"
        >
          {drafts.length > 1 && (
            <div className="flex items-center justify-between">
              <h4 className="font-bold">고칠 것 {index + 1}</h4>
              <Button
                type="button"
                variant="outline"
                aria-label={`고칠 것 ${index + 1} 지우기`}
                className="size-11"
                onClick={() => setDrafts(drafts.filter(({ id }) => id !== draft.id))}
              >
                <Minus className="size-5" aria-hidden />
              </Button>
            </div>
          )}
          <DraftFields
            draft={draft}
            // 다른 줄에서 이미 빼기로 한 질문은 다시 고르지 않게 한다.
            removable={removable.filter(
              ({ key }) =>
                !drafts.some((d) => d.id !== draft.id && d.kind === "REMOVE" && d.key === key),
            )}
            onChange={(change) => update(draft.id, change)}
          />
        </section>
      ))}

      <Button
        type="button"
        variant="secondary"
        className="h-12 text-base"
        onClick={() => setDrafts([...drafts, newDraft(drafts[drafts.length - 1].id + 1)])}
      >
        <Plus className="size-5" aria-hidden /> 고칠 것 추가
      </Button>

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

function DraftFields({
  draft,
  removable,
  onChange,
}: {
  draft: Draft;
  removable: HtmlField[];
  onChange: (change: Partial<Draft>) => void;
}) {
  const { id, kind, label, answer, choices, required, key, text } = draft;
  return (
    <>
      <fieldset>
        <legend className="sr-only">고칠 것</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          <Choice
            name={`kind-${id}`}
            label={
              <span className="flex items-center gap-1.5">
                <Plus className="size-4" aria-hidden /> 질문 추가
              </span>
            }
            checked={kind === "ADD"}
            onChange={() => onChange({ kind: "ADD" })}
          />
          {removable.length > 0 && (
            <Choice
              name={`kind-${id}`}
              label={
                <span className="flex items-center gap-1.5">
                  <Minus className="size-4" aria-hidden /> 질문 빼기
                </span>
              }
              checked={kind === "REMOVE"}
              onChange={() => onChange({ kind: "REMOVE" })}
            />
          )}
          <Choice
            name={`kind-${id}`}
            label="글·디자인"
            checked={kind === "STYLE"}
            onChange={() => onChange({ kind: "STYLE" })}
          />
        </div>
      </fieldset>

      {kind === "ADD" && (
        <>
          <div className="grid gap-2">
            <Label htmlFor={`question-${id}`}>추가할 질문</Label>
            <Input
              id={`question-${id}`}
              value={label}
              onChange={(event) => onChange({ label: event.target.value })}
              placeholder="예: 생년월일"
              maxLength={100}
              className="h-12"
            />
          </div>
          <fieldset>
            <legend className="text-sm font-medium">답하는 방법</legend>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {ANSWERS.map((item) => (
                <Choice
                  key={item.value}
                  name={`answer-${id}`}
                  label={item.label}
                  checked={answer === item.value}
                  onChange={() => onChange({ answer: item.value })}
                />
              ))}
            </div>
          </fieldset>
          {isPicking(draft) && (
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
        </>
      )}

      {kind === "REMOVE" && (
        <fieldset>
          <legend className="text-sm font-medium">뺄 질문</legend>
          <div className="mt-2 grid gap-2">
            {removable.map((field) => (
              <Choice
                key={field.key}
                name={`remove-${id}`}
                label={field.label}
                checked={key === field.key}
                onChange={() => onChange({ key: field.key })}
              />
            ))}
          </div>
        </fieldset>
      )}

      {kind === "STYLE" && (
        <div className="grid gap-2">
          <Label htmlFor={`style-${id}`}>어떻게 고칠까요?</Label>
          <textarea
            id={`style-${id}`}
            value={text}
            onChange={(event) => onChange({ text: event.target.value })}
            placeholder="예: 제목을 '설날 맞이 무료 나눔'으로 바꾸고 배경을 연한 하늘색으로 해줘"
            maxLength={1000}
            className={TEXTAREA}
          />
        </div>
      )}
    </>
  );
}
