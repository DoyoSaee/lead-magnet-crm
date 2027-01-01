import type { ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDay } from "@/lib/format";
import { type Period, periodText } from "@/lib/period";

/** 모집 시작일과 마감일. 신청 페이지에 적힌 날짜와 다르면 알려준다. */
export function PeriodFields({
  period,
  page,
  onChange,
  children,
}: {
  period: Period;
  /** 신청 페이지에 적힌 기간 */
  page: Period | null;
  onChange: (period: Period) => void;
  /** 날짜가 다를 때 덧붙일 말 */
  children?: ReactNode;
}) {
  const { startDate, deadline } = period;
  const different =
    page &&
    ((page.startDate && page.startDate !== startDate) ||
      (page.deadline && page.deadline !== deadline));
  return (
    <div className="grid gap-2">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="grid gap-2">
          <Label htmlFor="start-date">모집 시작일 (선택)</Label>
          <Input
            id="start-date"
            type="date"
            value={startDate ?? ""}
            onChange={(event) => onChange({ ...period, startDate: event.target.value || null })}
            className="h-12"
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="deadline">모집 마감일 (선택)</Label>
          <Input
            id="deadline"
            type="date"
            min={startDate ?? undefined}
            value={deadline ?? ""}
            onChange={(event) => onChange({ ...period, deadline: event.target.value || null })}
            className="h-12"
          />
        </div>
      </div>
      <p className="text-sm text-muted-foreground">시작일을 비우면 공개하자마자 신청을 받아요.</p>
      {different && (
        <p role="status" className="font-bold text-warning">
          신청 페이지에는 {periodText(page, formatDay)}라고 적혀 있어요.{children}
        </p>
      )}
    </div>
  );
}
