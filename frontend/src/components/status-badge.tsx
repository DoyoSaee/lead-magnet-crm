import type { Status } from "@/lib/campaign";
import { cn } from "@/lib/utils";

const LABELS: Record<Status, string> = {
  draft: "작성 중",
  upcoming: "모집 예정",
  published: "공개 중",
  closed: "모집 끝남",
};

/** 상태는 고른 테마와 상관없이 늘 같은 색으로 보여준다. */
export function StatusBadge({ status }: { status: Status }) {
  const active = status === "published";
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 text-xs/5.5 font-bold",
        active ? "bg-success-soft text-success" : "bg-muted text-muted-foreground",
      )}
    >
      {active && <span className="size-1.5 rounded-full bg-success" aria-hidden />}
      {LABELS[status]}
    </span>
  );
}
