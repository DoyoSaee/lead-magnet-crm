import { cn } from "@/lib/utils";

/** 상태는 고른 테마와 상관없이 늘 같은 색으로 보여준다. */
export function StatusBadge({ published }: { published: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 text-xs/5.5 font-bold",
        published ? "bg-success-soft text-success" : "bg-muted text-muted-foreground",
      )}
    >
      {published && <span className="size-1.5 rounded-full bg-success" aria-hidden />}
      {published ? "공개 중" : "작성 중"}
    </span>
  );
}
