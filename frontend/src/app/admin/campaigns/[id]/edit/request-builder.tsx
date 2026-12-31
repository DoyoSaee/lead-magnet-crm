"use client";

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

/** 고칠 것을 골라서 채우면 AI에 붙여 넣을 요청문을 만든다. */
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
  onCopy: (request: EditRequest | null, prompt: string) => void;
}) {
  const [kind, setKind] = useState<EditRequest["kind"]>("ADD");
  const [label, setLabel] = useState("");
  const [answer, setAnswer] = useState<Answer>("TEXT");
  const [choices, setChoices] = useState("");
  const [required, setRequired] = useState(true);
  const [key, setKey] = useState("");
  const [text, setText] = useState("");

  const request = readRequest();
  // 마감일만 바꿔도 페이지에 적힌 날짜를 고쳐야 한다.
  const ready = request !== null || page.deadline !== deadline;
  const prompt = buildEditPrompt({ page, request, deadline, html });

  function readRequest(): EditRequest | null {
    if (kind === "REMOVE") return key ? { kind, key } : null;
    if (kind === "STYLE") return text.trim() ? { kind, text } : null;
    if (!label.trim()) return null;
    const list = choices
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const picking = answer === "ONE" || answer === "MANY";
    if (picking && list.length < 2) return null;
    // 여러 개 고르기는 칸마다 필수가 되어 버려서 꼭 답하게 할 수 없다.
    return { kind, label, answer, choices: list, required: required && answer !== "MANY" };
  }

  return (
    <div className="grid gap-5">
      <fieldset>
        <legend className="sr-only">고칠 것</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          <Choice
            name="kind"
            label="질문 추가"
            checked={kind === "ADD"}
            onChange={() => setKind("ADD")}
          />
          {removable.length > 0 && (
            <Choice
              name="kind"
              label="질문 빼기"
              checked={kind === "REMOVE"}
              onChange={() => setKind("REMOVE")}
            />
          )}
          <Choice
            name="kind"
            label="글·디자인"
            checked={kind === "STYLE"}
            onChange={() => setKind("STYLE")}
          />
        </div>
      </fieldset>

      {kind === "ADD" && (
        <>
          <div className="grid gap-2">
            <Label htmlFor="question">추가할 질문</Label>
            <Input
              id="question"
              value={label}
              onChange={(event) => setLabel(event.target.value)}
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
                  name="answer"
                  label={item.label}
                  checked={answer === item.value}
                  onChange={() => setAnswer(item.value)}
                />
              ))}
            </div>
          </fieldset>
          {(answer === "ONE" || answer === "MANY") && (
            <div className="grid gap-2">
              <Label htmlFor="choices">선택지 (한 줄에 하나씩)</Label>
              <textarea
                id="choices"
                value={choices}
                onChange={(event) => setChoices(event.target.value)}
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
                onChange={(event) => setRequired(event.target.checked)}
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
                name="remove"
                label={field.label}
                checked={key === field.key}
                onChange={() => setKey(field.key)}
              />
            ))}
          </div>
        </fieldset>
      )}

      {kind === "STYLE" && (
        <div className="grid gap-2">
          <Label htmlFor="style">어떻게 고칠까요?</Label>
          <textarea
            id="style"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="예: 제목을 '설날 맞이 무료 나눔'으로 바꾸고 배경을 연한 하늘색으로 해줘"
            maxLength={1000}
            className={TEXTAREA}
          />
        </div>
      )}

      {ready ? (
        <div className="grid gap-3">
          {html === null && (
            <p className="font-bold text-warning">
              페이지가 길어서 요청문에 넣지 못했어요. 지금 쓰는 HTML 파일도 함께 첨부해 주세요.
            </p>
          )}
          <CopyPrompt text={prompt} onCopy={() => onCopy(request, prompt)} />
        </div>
      ) : (
        <Button type="button" variant="outline" disabled className="h-12 text-base">
          요청문 복사
        </Button>
      )}
    </div>
  );
}
