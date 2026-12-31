import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { PageThumbnail } from "@/components/page-thumbnail";
import { buttonVariants } from "@/components/ui/button";
import { getFromBackend } from "@/lib/backend";
import { formatDate } from "@/lib/format";
import type { HtmlFileListItem } from "@/lib/html-file";
import { cn } from "@/lib/utils";

export default async function HtmlListPage() {
  const files = await getFromBackend<HtmlFileListItem[]>("/html-files");
  return (
    <>
      <div className="md:hidden">
        <BackLink href="/admin">캠페인 목록</BackLink>
      </div>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[1.625rem] leading-tight font-extrabold tracking-tight md:text-[1.75rem]">
          페이지 보관함
        </h1>
        <Link href="/admin/campaigns/new" className={cn(buttonVariants(), "h-11 px-4")}>
          캠페인 만들기
        </Link>
      </div>
      {files.length === 0 ? (
        <p className="mt-6 text-muted-foreground">
          아직 올린 신청 페이지가 없어요. 캠페인을 만들 때 올린 페이지가 여기에 모여요.
        </p>
      ) : (
        <ul className="mt-6 grid grid-cols-2 gap-x-3 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
          {files.map((file) => (
            <li key={file.id}>
              <Link href={`/admin/html/${file.id}`} className="group block">
                <PageThumbnail
                  src={`/api/html-files/${file.id}/preview`}
                  scale={0.45}
                  className="aspect-3/4 group-hover:border-primary"
                />
                <span className="mt-2 line-clamp-2 font-bold break-words">{file.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {formatDate(file.createdAt)}
                </span>
                {file.warningCount > 0 && (
                  <span className="mt-1.5 inline-block rounded-md bg-warning-soft px-2 py-0.5 text-xs font-bold text-warning">
                    확인 필요 {file.warningCount}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
