"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { callApi, messageOf } from "@/lib/api-client";
import type { Campaign, DedupField, FieldMapping } from "@/lib/campaign";
import type { HtmlField } from "@/lib/html-file";
import { cn } from "@/lib/utils";
import { StepTitle } from "../flow-header";

const TEXT_TYPES = ["text", "tel", "email", "number", "search", "textarea"];
const canBeContact = (field: HtmlField) => !field.options && TEXT_TYPES.includes(field.type);
const KINDS = [
  { value: "PHONE", label: "휴대폰 번호" },
  { value: "EMAIL", label: "이메일" },
] as const;

/** 앱이 연락처 칸을 찾지 못했거나 잘못 찾았을 때만 운영자에게 묻는다. */
export function ContactStep({ campaign }: { campaign: Campaign }) {
  const router = useRouter();
  const { id, mapping, dedupField } = campaign;
  const fields = campaign.htmlFile.fields.filter(canBeContact);
  const [key, setKey] = useState(mapping.find((m) => m.target === dedupField)?.key ?? "");
  const [kind, setKind] = useState<DedupField>(dedupField ?? "PHONE");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    // 같은 종류로 저장하던 다른 칸의 답은 추가 항목으로 남긴다.
    const next = mapping.map((m): FieldMapping => {
      if (m.key === key) return { key, target: kind };
      return m.target === kind ? { ...m, target: "EXTRA" } : m;
    });
    try {
      await callApi(`/campaigns/${id}/mapping`, "PUT", { mapping: next, dedupField: kind });
      router.push(`/admin/campaigns/${id}?step=test`);
    } catch (reason) {
      setError(messageOf(reason));
      setPending(false);
    }
  }

  if (fields.length === 0) {
    return (
      <div>
        <StepTitle title="신청 페이지에 연락처를 적는 칸이 없어요" />
        <p className="mt-3">AI에게 휴대폰 번호 칸을 넣어 달라고 한 뒤 다시 올려 주세요.</p>
        <Link
          href={`/admin/campaigns/${id}?step=page`}
          className={cn(buttonVariants(), "mt-8 h-12 w-full text-base")}
        >
          페이지 다시 올리기
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit}>
      <StepTitle title="연락처를 적는 칸은 어느 건가요?" />
      <fieldset className="mt-5 grid gap-2">
        <legend className="sr-only">연락처를 적는 칸</legend>
        {fields.map((field) => (
          <Choice
            key={field.key}
            name="field"
            label={field.label}
            checked={key === field.key}
            onChange={() => setKey(field.key)}
          />
        ))}
      </fieldset>
      <fieldset className="mt-8">
        <legend className="text-lg font-bold">무엇을 적는 칸인가요?</legend>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {KINDS.map(({ value, label }) => (
            <Choice
              key={value}
              name="kind"
              label={label}
              checked={kind === value}
              onChange={() => setKind(value)}
            />
          ))}
        </div>
      </fieldset>
      {error && (
        <p role="alert" className="mt-4 text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" disabled={!key || pending} className="mt-8 h-12 w-full text-base">
        {pending ? "저장하는 중…" : "다음"}
      </Button>
    </form>
  );
}

function Choice({
  name,
  label,
  checked,
  onChange,
}: {
  name: string;
  label: string;
  checked: boolean;
  onChange: () => void;
}) {
  return (
    <label className="flex min-h-13 cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 font-bold [overflow-wrap:anywhere] has-checked:border-primary has-checked:bg-secondary">
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="size-5 shrink-0 accent-primary"
      />
      {label}
    </label>
  );
}
