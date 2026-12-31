"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { NativeSelect } from "@/components/native-select";
import { Button } from "@/components/ui/button";
import { callApi, messageOf } from "@/lib/api-client";
import type { Campaign, DedupField, FieldMapping, Target } from "@/lib/campaign";
import { type HtmlField, isRequiredCheck } from "@/lib/html-file";
import { StepTitle } from "../flow-header";

type Choice = Target | "NONE";
type Choices = Record<string, Choice>;

const TEXT_TYPES = ["text", "tel", "email", "number", "search", "textarea"];
const canBeContact = (field: HtmlField) => !field.options && TEXT_TYPES.includes(field.type);
const CONTACT_LABELS = { PHONE: "연락처", EMAIL: "이메일" };

/** 앱이 미리 고른 저장할 칸이 없거나 틀렸을 때 운영자가 직접 고른다. */
export function FieldsStep({ campaign }: { campaign: Campaign }) {
  const router = useRouter();
  const { id } = campaign;
  const fields = campaign.htmlFile.fields.filter((field) => !isRequiredCheck(field));
  const [choices, setChoices] = useState<Choices>(() =>
    Object.fromEntries(
      fields.map(({ key }) => [key, campaign.mapping.find((m) => m.key === key)?.target ?? "NONE"]),
    ),
  );
  const [dedupField, setDedupField] = useState<DedupField | null>(campaign.dedupField);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const contacts = contactsIn(choices);

  function apply(next: Choices) {
    const nextContacts = contactsIn(next);
    setChoices(next);
    // 고른 기준이 명단에서 빠졌으면 남은 연락 수단으로 바꾼다.
    if (!dedupField || !nextContacts.includes(dedupField)) setDedupField(nextContacts[0] ?? null);
    setDirty(true);
  }

  function handleChoose(key: string, choice: Choice) {
    const next = { ...choices, [key]: choice };
    // 이름, 연락처, 이메일은 한 칸에만 연결한다. 밀려난 칸의 답은 추가 항목으로 남긴다.
    if (choice !== "NONE" && choice !== "EXTRA") {
      for (const other of Object.keys(next)) {
        if (other !== key && next[other] === choice) next[other] = "EXTRA";
      }
    }
    apply(next);
  }

  async function handleNext() {
    setPending(true);
    setError("");
    try {
      // 바뀐 것이 없으면 저장하지 않아서 이전 테스트 결과를 유지한다.
      if (dirty) {
        const mapping = Object.entries(choices)
          .filter(([, target]) => target !== "NONE")
          .map(([key, target]) => ({ key, target }) as FieldMapping);
        await callApi(`/campaigns/${id}/mapping`, "PUT", { mapping, dedupField });
      }
      router.push(`/admin/campaigns/${id}?step=test`);
    } catch (reason) {
      setError(messageOf(reason));
      setPending(false);
    }
  }

  return (
    <div>
      <StepTitle
        title={
          campaign.dedupField
            ? "명단에 저장할 내용 바꾸기"
            : "연락처나 이메일을 받는 칸을 골라 주세요"
        }
      />
      <ul className="mt-5 grid gap-3">
        {fields.map((field) => (
          <li
            key={field.key}
            className="relative grid grid-cols-[minmax(0,1fr)_8.5rem] items-center gap-x-8 sm:grid-cols-[minmax(0,1fr)_12rem]"
          >
            <label
              htmlFor={`target-${field.key}`}
              className="line-clamp-3 font-bold [overflow-wrap:anywhere]"
            >
              {field.label}
            </label>
            <ArrowRight
              className="absolute right-[9.25rem] size-4 text-muted-foreground sm:right-[12.75rem]"
              aria-hidden
            />
            <NativeSelect
              id={`target-${field.key}`}
              value={choices[field.key]}
              disabled={pending}
              onChange={(event) => handleChoose(field.key, event.target.value as Choice)}
            >
              {canBeContact(field) && (
                <>
                  <option value="NAME">이름</option>
                  <option value="PHONE">연락처</option>
                  <option value="EMAIL">이메일</option>
                </>
              )}
              <option value="EXTRA">그대로 저장</option>
              <option value="NONE">저장 안 함</option>
            </NativeSelect>
          </li>
        ))}
      </ul>

      <div className="mt-6">
        {contacts.length === 0 && (
          <p role="status" className="text-sm font-medium text-destructive">
            하나는 있어야 신청자에게 연락할 수 있어요.
          </p>
        )}
        {contacts.length === 1 && (
          <p className="text-sm text-muted-foreground">
            같은 {contacts[0] === "PHONE" ? "연락처로" : "이메일로"} 또 신청하면 첫 신청만 저장해요.
          </p>
        )}
        {contacts.length === 2 && (
          <fieldset>
            <legend className="font-bold">무엇으로 중복 신청을 확인할까요?</legend>
            <p className="mt-1 text-sm text-muted-foreground">
              고른 값이 같으면 첫 신청만 저장해요.
            </p>
            <div className="flex gap-6">
              {contacts.map((target) => (
                <label key={target} className="flex h-11 items-center gap-2">
                  <input
                    type="radio"
                    name="dedupField"
                    checked={dedupField === target}
                    onChange={() => {
                      setDedupField(target);
                      setDirty(true);
                    }}
                    className="size-5 accent-primary"
                  />
                  {CONTACT_LABELS[target]}
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <Button
        type="button"
        disabled={pending || contacts.length === 0}
        className="mt-8 h-12 w-full text-base"
        onClick={handleNext}
      >
        {pending ? "저장하는 중…" : dirty ? "저장하고 테스트하기" : "테스트하기"}
        <ArrowRight className="size-5" aria-hidden />
      </Button>
    </div>
  );
}

function contactsIn(choices: Choices): DedupField[] {
  const targets = Object.values(choices);
  return (["PHONE", "EMAIL"] as const).filter((target) => targets.includes(target));
}
