"use client";

import { ChevronRight, Download, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PageThumbnail } from "@/components/page-thumbnail";
import { Button } from "@/components/ui/button";
import { callApi, messageOf } from "@/lib/api-client";
import { downloadHtml } from "@/lib/download-html";
import { formatDate } from "@/lib/format";
import type { HtmlFileListItem } from "@/lib/html-file";

/** 한 줄에 하나씩 보여주고, 골라서 한 번에 내려받거나 지운다. 캠페인에서 쓰는 페이지는 지우지 않는다. */
export function ArchiveList({ files }: { files: HtmlFileListItem[] }) {
  const router = useRouter();
  const [selected, setSelected] = useState<string[]>([]);
  const [message, setMessage] = useState<{ text: string; failed: boolean } | null>(null);
  const [pending, setPending] = useState<"download" | "delete" | null>(null);

  // 지운 뒤 목록이 바뀌면 사라진 페이지는 고른 것에서 뺀다.
  const chosen = files.filter(({ id }) => selected.includes(id));
  const deletable = chosen.filter(({ inUse }) => !inUse);
  const allChosen = chosen.length === files.length;

  async function handleDownload() {
    setPending("download");
    setMessage(null);
    try {
      await downloadHtml(chosen);
    } catch (reason) {
      setMessage({ text: messageOf(reason), failed: true });
    }
    setPending(null);
  }

  async function handleDelete() {
    const using = chosen.length - deletable.length;
    const question = `페이지 ${deletable.length}개를 삭제할까요? 되돌릴 수 없어요.`;
    if (!window.confirm(using ? `${question}\n캠페인에서 쓰는 ${using}개는 남겨요.` : question)) {
      return;
    }
    setPending("delete");
    setMessage(null);
    try {
      const { deleted } = await callApi<{ deleted: number }>("/html-files/bulk-delete", "POST", {
        ids: deletable.map(({ id }) => id),
      });
      const kept = deletable.length - deleted;
      setMessage({
        text: `${deleted}개를 삭제했어요.${kept > 0 ? ` ${kept}개는 캠페인에서 쓰기 시작해서 남겼어요.` : ""}`,
        failed: false,
      });
      setSelected([]);
      router.refresh();
    } catch (reason) {
      setMessage({ text: messageOf(reason), failed: true });
    }
    setPending(null);
  }

  return (
    <div className="mt-4">
      <div className="flex min-h-14 items-center justify-between gap-3 rounded-t-2xl border bg-muted px-4 py-1.5">
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-bold">
          <input
            type="checkbox"
            checked={allChosen}
            onChange={() => setSelected(allChosen ? [] : files.map(({ id }) => id))}
            className="size-5 accent-primary"
          />
          {chosen.length > 0 ? `${chosen.length}개 선택` : "모두 선택"}
        </label>
        {chosen.length > 0 && (
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={pending !== null}
              className="h-11 px-3 sm:px-4"
              onClick={handleDownload}
            >
              <Download aria-hidden /> 다운로드
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={pending !== null || deletable.length === 0}
              className="h-11 px-3 sm:px-4"
              onClick={handleDelete}
            >
              <Trash2 aria-hidden /> 삭제
            </Button>
          </div>
        )}
      </div>
      <ul className="divide-y rounded-b-2xl border border-t-0">
        {files.map((file) => (
          <li key={file.id} className="flex items-center has-[a:hover]:bg-muted">
            <label className="grid size-13 shrink-0 cursor-pointer place-content-center">
              <input
                type="checkbox"
                aria-label={`${file.name} 선택`}
                checked={chosen.includes(file)}
                onChange={() =>
                  setSelected(
                    selected.includes(file.id)
                      ? selected.filter((id) => id !== file.id)
                      : [...selected, file.id],
                  )
                }
                className="size-5 accent-primary"
              />
            </label>
            <Link
              href={`/admin/html/${file.id}`}
              className="flex min-w-0 flex-1 items-center gap-4 py-3 pr-4"
            >
              <PageThumbnail
                src={`/api/html-files/${file.id}/preview`}
                scale={0.15}
                className="h-18 w-14 shrink-0"
              />
              <span className="grid min-w-0 flex-1 gap-1">
                <span className="line-clamp-2 font-bold break-words">{file.name}</span>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                  {formatDate(file.createdAt)}
                  {file.inUse && <span className="font-bold text-success">캠페인에서 쓰는 중</span>}
                  {file.warningCount > 0 && (
                    <span className="font-bold text-warning">확인 필요 {file.warningCount}</span>
                  )}
                </span>
              </span>
              <ChevronRight className="size-5 shrink-0" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      {message && (
        <p
          role={message.failed ? "alert" : "status"}
          className={`mt-3 font-bold ${message.failed ? "text-destructive" : ""}`}
        >
          {message.text}
        </p>
      )}
    </div>
  );
}
