import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { getFromBackend } from "@/lib/backend";
import type { HtmlFileSummary } from "@/lib/html-file";
import { cn } from "@/lib/utils";

const formatDate = (value: string) =>
  new Date(value).toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    dateStyle: "medium",
    timeStyle: "short",
  });

export default async function HtmlListPage() {
  const files = await getFromBackend<HtmlFileSummary[]>("/html-files");
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">등록한 HTML</h1>
        <Link href="/admin/html/new" className={cn(buttonVariants(), "h-11 px-4")}>
          HTML 등록
        </Link>
      </div>
      {files.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">
          아직 등록한 HTML이 없습니다. AI로 만든 신청 페이지를 등록해 주세요.
        </p>
      ) : (
        <ul className="mt-4 divide-y rounded-xl border">
          {files.map((file) => (
            <li key={file.id}>
              <Link href={`/admin/html/${file.id}`} className="block p-4 hover:bg-muted">
                <span className="block font-medium break-words">{file.name}</span>
                <span className="text-sm text-muted-foreground">{formatDate(file.createdAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
