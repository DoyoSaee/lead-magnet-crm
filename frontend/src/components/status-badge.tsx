import { cn } from "@/lib/utils";

export function StatusBadge({ published }: { published: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 text-xs/5.5 font-bold",
        published ? "bg-secondary text-secondary-foreground" : "bg-muted text-muted-foreground",
      )}
    >
      {published && <span className="size-1.5 rounded-full bg-primary" aria-hidden />}
      {published ? "공개 중" : "작성 중"}
    </span>
  );
}
