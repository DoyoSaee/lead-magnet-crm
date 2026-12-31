import { Check, ChevronLeft } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

const STEPS = [
  { key: "page", label: "신청 페이지" },
  { key: "fields", label: "저장 항목" },
  { key: "test", label: "테스트·공개" },
] as const;

export type Step = (typeof STEPS)[number]["key"];

/** 캠페인 만들기의 현재 단계. 지나온 단계는 눌러서 돌아갈 수 있다. */
export function FlowHeader({ step, campaignId }: { step: Step; campaignId?: string }) {
  const current = STEPS.findIndex(({ key }) => key === step);
  const hrefOf = (index: number) => `/admin/campaigns/${campaignId}?step=${STEPS[index].key}`;

  return (
    <div data-flow>
      <div className="relative flex h-11 items-center max-md:-mt-3 max-md:justify-center">
        <Link
          href={current === 0 ? "/admin" : hrefOf(current - 1)}
          aria-label={current === 0 ? "캠페인 목록으로" : "이전 단계로"}
          className="absolute -left-3 grid size-11 place-content-center md:static md:-ml-3"
        >
          <ChevronLeft className="size-6" aria-hidden />
        </Link>
        <p className="text-lg font-bold md:text-2xl md:font-extrabold md:tracking-tight">
          캠페인 만들기
        </p>
      </div>
      <ol className="mt-3 grid max-w-xl grid-cols-3 lg:max-w-132 gap-1.5 text-sm font-bold">
        {STEPS.map(({ key, label }, index) => {
          const done = index < current;
          const content = (
            <span
              className={cn(
                "flex min-h-11 items-start gap-1 border-t-3 border-border pt-2 text-muted-foreground",
                index === current && "border-primary text-primary",
                done && "border-primary/30 text-secondary-foreground",
              )}
            >
              {done ? (
                <Check className="mt-0.5 size-4 shrink-0" aria-label="완료" />
              ) : (
                <span>{index + 1}</span>
              )}
              {label}
            </span>
          );
          return (
            <li key={key} aria-current={index === current ? "step" : undefined}>
              {done && campaignId ? <Link href={hrefOf(index)}>{content}</Link> : content}
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function StepTitle({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mt-5">
      <h1 className="text-[1.375rem] leading-tight font-bold tracking-tight">{title}</h1>
      <p className="mt-1.5 text-sm text-muted-foreground">{children}</p>
    </div>
  );
}
