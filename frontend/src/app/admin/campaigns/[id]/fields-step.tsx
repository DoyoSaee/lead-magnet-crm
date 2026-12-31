"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { NativeSelect } from "@/components/native-select";
import { Button } from "@/components/ui/button";
import { callApi, messageOf } from "@/lib/api-client";
import type { Campaign, DedupField, FieldMapping, Target } from "@/lib/campaign";
import type { HtmlField } from "@/lib/html-file";
import { cn } from "@/lib/utils";
import { StepTitle } from "../flow-header";

type Choice = Target | "NONE";
type Choices = Record<string, Choice>;

const TEXT_TYPES = ["text", "tel", "email", "number", "search", "textarea"];
const canBeContact = (field: HtmlField) => !field.options && TEXT_TYPES.includes(field.type);
const CONTACT_LABELS = { PHONE: "연락처", EMAIL: "이메일" };

/** 2단계: 신청자가 적은 내용 중 명단에 남길 것을 고른다. */
export function FieldsStep({ campaign }: { campaign: Campaign }) {
  const router = useRouter();
  const { id, htmlFile } = campaign;
  const [choices, setChoices] = useState<Choices>(() =>
    Object.fromEntries(
      htmlFile.fields.map(({ key }) => [
        key,
        campaign.mapping.find((m) => m.key === key)?.target ?? "NONE",
      ]),
    ),
  );
  const [dedupField, setDedupField] = useState<DedupField | null>(campaign.dedupField);
  const [dirty, setDirty] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const contacts = contactsIn(choices);
  const ignored = htmlFile.fields.filter(({ key }) => choices[key] === "NONE");

  function apply(next: Choices) {
    const nextContacts = contactsIn(next);
    setChoices(next);
    // 고른 기준이 명단에서 빠졌으면 남은 연락 수단으로 바꾼다.
    if (!dedupField || !nextContacts.includes(dedupField)) setDedupField(nextContacts[0] ?? null);
    setDirty(true);
  }

  function handleChoose(key: string, choice: Choice) {
    const next = { ...choices, [key]: choice };
    // 이름, 연락처, 이메일은 한 칸에만 연결한다.
    if (choice !== "NONE" && choice !== "EXTRA") {
      for (const other of Object.keys(next)) {
        if (other !== key && next[other] === choice) next[other] = "NONE";
      }
    }
    apply(next);
  }

  function handleKeepAll() {
    apply(
      Object.fromEntries(
        Object.entries(choices).map(([key, choice]) => [key, choice === "NONE" ? "EXTRA" : choice]),
      ),
    );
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
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12">
      <div className="max-w-xl">
        <StepTitle title="명단에 어떤 정보를 남길까요?">
          앱이 미리 고른 항목이 맞는지 확인해 주세요.
        </StepTitle>

        <details className="mt-4 lg:hidden">
          <summary className="cursor-pointer py-2 text-sm font-bold text-primary">
            신청 페이지 보면서 고르기
          </summary>
          <PagePreview htmlFileId={htmlFile.id} className="h-96" />
        </details>

        <div className="mt-4 grid grid-cols-[minmax(0,1fr)_8.5rem] gap-x-8 text-sm text-muted-foreground sm:grid-cols-[minmax(0,1fr)_12rem]">
          <span>신청 페이지</span>
          <span>신청자 명단</span>
        </div>
        <ul className="mt-2 grid gap-3">
          {htmlFile.fields.map((field) => (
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
                <option value="EXTRA">추가 항목</option>
                <option value="NONE">저장 안 함</option>
              </NativeSelect>
            </li>
          ))}
        </ul>

        {ignored.length > 0 && (
          <div className="mt-4 rounded-xl bg-warning-soft p-4 text-sm text-warning">
            <p>
              <b>{ignored.length}개 항목은 명단에 남지 않아요.</b>{" "}
              {ignored.map((field) => shorten(field.label)).join(", ")}
            </p>
            <Button
              type="button"
              variant="outline"
              className="mt-3 h-11 w-full border-warning/40 text-warning hover:text-warning sm:w-fit sm:px-4"
              onClick={handleKeepAll}
            >
              모두 추가 항목으로 남기기
            </Button>
          </div>
        )}

        <div className="mt-6">
          {contacts.length === 0 && (
            <p role="alert" className="text-sm font-medium text-destructive">
              신청자에게 연락할 수 있게 연락처나 이메일을 하나 골라 주세요.
            </p>
          )}
          {contacts.length === 1 && (
            <>
              <p className="font-bold">
                {contacts[0] === "PHONE" ? "연락처로" : "이메일로"} 중복 신청을 확인해요
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                신청할 때 꼭 받아요. 값이 같으면 첫 신청만 저장해요.
              </p>
            </>
          )}
          {contacts.length === 2 && (
            <fieldset>
              <legend className="font-bold">무엇으로 중복 신청을 확인할까요?</legend>
              <p className="mt-1 text-sm text-muted-foreground">
                고른 값은 신청할 때 꼭 받아요. 값이 같으면 첫 신청만 저장해요.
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

      <aside className="hidden lg:block">
        <p className="mb-2 font-bold">신청 페이지 미리보기</p>
        <PagePreview htmlFileId={htmlFile.id} className="sticky top-8 h-[min(40rem,80dvh)]" />
      </aside>
    </div>
  );
}

/** 읽기 전용 미리보기. 여기서는 신청할 수 없다. */
function PagePreview({ htmlFileId, className }: { htmlFileId: string; className?: string }) {
  return (
    <iframe
      src={`/api/html-files/${htmlFileId}/preview`}
      title="신청 페이지 미리보기"
      loading="lazy"
      sandbox="allow-scripts"
      referrerPolicy="no-referrer"
      className={cn("w-full rounded-2xl border bg-white", className)}
    />
  );
}

function contactsIn(choices: Choices): DedupField[] {
  const targets = Object.values(choices);
  return (["PHONE", "EMAIL"] as const).filter((target) => targets.includes(target));
}

const shorten = (label: string) => (label.length > 16 ? `${label.slice(0, 16)}…` : label);
