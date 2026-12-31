import { cn } from "@/lib/utils";

/** 읽기 전용 미리보기. 여기서는 신청할 수 없다. */
export function PagePreview({ htmlFileId, className }: { htmlFileId: string; className?: string }) {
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
