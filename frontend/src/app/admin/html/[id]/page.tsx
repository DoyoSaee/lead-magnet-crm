import Link from "next/link";
import { PageThumbnail } from "@/components/page-thumbnail";
import { buttonVariants } from "@/components/ui/button";
import { WarningBox } from "@/components/warning-box";
import { getFromBackend } from "@/lib/backend";
import { type HtmlFile, TARGET_LABELS } from "@/lib/html-file";
import { cn } from "@/lib/utils";
import { DeleteButton } from "./delete-button";

export default async function HtmlDetailPage({ params }: PageProps<"/admin/html/[id]">) {
  const { id } = await params;
  const file = await getFromBackend<HtmlFile>(`/html-files/${id}`);
  return (
    <>
      <Link href="/admin/html" className="text-sm text-muted-foreground underline">
        페이지 보관함
      </Link>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight break-words">{file.name}</h1>
      <PageThumbnail
        src={`/api/html-files/${id}/preview`}
        scale={0.6}
        className="mt-4 aspect-3/4 w-56"
      />

      <Link
        href={`/admin/campaigns/new?htmlFileId=${id}`}
        className={cn(buttonVariants(), "mt-4 h-12 w-full text-base sm:w-fit sm:px-6")}
      >
        이 페이지로 캠페인 만들기
      </Link>

      {file.warnings.length > 0 && (
        <div className="mt-6">
          <WarningBox issues={file.warnings} />
        </div>
      )}

      <section className="mt-6">
        <h2 className="text-lg font-bold">찾은 입력칸 {file.fields.length}개</h2>
        <ul className="mt-3 divide-y rounded-xl border">
          {file.fields.map((field) => (
            <li key={field.key} className="flex items-start justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-medium break-words">
                  {field.label}
                  {field.required && <span className="text-destructive"> (필수)</span>}
                </p>
                {field.options && (
                  <p className="text-sm break-words text-muted-foreground">
                    {field.options.map((option) => option.label).join(", ")}
                  </p>
                )}
              </div>
              {field.suggestion && (
                <span className="shrink-0 rounded-full bg-secondary px-2.5 py-1 text-xs font-medium">
                  {TARGET_LABELS[field.suggestion]}
                </span>
              )}
            </li>
          ))}
        </ul>
        <p className="mt-2 text-sm text-muted-foreground">
          이름, 연락처, 이메일 표시는 앱이 미리 고른 거예요. 캠페인을 만들 때 바꿀 수 있어요.
        </p>
      </section>

      <div className="mt-10">
        <DeleteButton id={id} name={file.name} />
      </div>
    </>
  );
}
