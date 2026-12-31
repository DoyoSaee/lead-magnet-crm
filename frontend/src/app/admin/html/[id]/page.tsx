import Link from "next/link";
import { CopyPrompt } from "@/components/copy-prompt";
import { IssueList } from "@/components/issue-list";
import { PageThumbnail } from "@/components/page-thumbnail";
import { getFromBackend } from "@/lib/backend";
import { buildFixPrompt, type HtmlFile, TARGET_LABELS } from "@/lib/html-file";
import { DeleteButton } from "./delete-button";

export default async function HtmlDetailPage({ params }: PageProps<"/admin/html/[id]">) {
  const { id } = await params;
  const file = await getFromBackend<HtmlFile>(`/html-files/${id}`);
  return (
    <>
      <Link href="/admin/html" className="text-sm text-muted-foreground underline">
        등록한 HTML
      </Link>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight break-words">{file.name}</h1>
      <PageThumbnail
        src={`/api/html-files/${id}/preview`}
        scale={0.6}
        className="mt-4 aspect-3/4 w-56"
      />

      {file.warnings.length > 0 && (
        <section className="mt-6 grid gap-3 rounded-xl border border-amber-400 bg-amber-50 p-4 text-amber-950">
          <h2 className="text-lg font-bold">등록했지만 확인이 필요합니다</h2>
          <IssueList issues={file.warnings} />
          <details>
            <summary className="cursor-pointer py-2 text-sm font-medium">
              AI 수정 요청문 보기
            </summary>
            <CopyPrompt text={buildFixPrompt(file.warnings)} />
          </details>
        </section>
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
          이름, 연락처, 이메일 표시는 앱이 미리 고른 것입니다. 캠페인을 만들 때 바꿀 수 있습니다.
        </p>
      </section>

      <div className="mt-10">
        <DeleteButton id={id} name={file.name} />
      </div>
    </>
  );
}
