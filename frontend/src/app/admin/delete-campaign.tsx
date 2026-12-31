"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { callApi, messageOf } from "@/lib/api-client";
import type { Status } from "@/lib/campaign";
import { formatCount } from "@/lib/format";

export function DeleteCampaign({
  id,
  name,
  status,
  submissions,
}: {
  id: string;
  name: string;
  status: Status;
  submissions: number;
}) {
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const [counting, startCounting] = useTransition();

  async function handleDelete() {
    setPending(true);
    setError("");
    try {
      await callApi<void>(`/campaigns/${id}`, "DELETE");
      dialog.current?.close();
      router.refresh();
    } catch (reason) {
      setError(messageOf(reason));
      setPending(false);
    }
  }

  return (
    <>
      <Button
        variant="destructive"
        aria-label={`${name} 삭제`}
        className="h-11 px-4"
        onClick={() => {
          dialog.current?.showModal();
          // 목록을 열어 둔 사이에 신청이 더 들어왔을 수 있다.
          startCounting(() => router.refresh());
        }}
      >
        <Trash2 aria-hidden /> 삭제
      </Button>
      <dialog
        ref={dialog}
        aria-labelledby={`delete-${id}`}
        className="m-auto w-[min(26rem,calc(100%-2.5rem))] rounded-2xl bg-background p-6 text-foreground backdrop:bg-foreground/60"
      >
        <h2 id={`delete-${id}`} className="text-xl font-bold">
          이 캠페인을 삭제할까요?
        </h2>
        <p className="mt-2 font-bold break-words">{name}</p>
        <ul className="mt-4 grid list-disc gap-1.5 pl-5">
          {status !== "draft" && <li>공유한 링크가 더는 열리지 않아요.</li>}
          {status !== "draft" && (
            <li className="font-bold text-destructive">
              신청자 명단 {counting ? "…" : formatCount(submissions)}건과 방문 기록도 지워져요.
            </li>
          )}
          {status === "published" && submissions > 0 && (
            <li>명단을 남기려면 삭제하지 말고 모집 끝내기를 눌러 주세요.</li>
          )}
          <li>되돌릴 수 없어요. 올린 페이지는 보관함에 남아요.</li>
        </ul>
        {error && (
          <p role="alert" className="mt-4 text-sm font-medium text-destructive">
            {error}
          </p>
        )}
        <div className="mt-6 grid grid-cols-2 gap-2">
          <Button
            variant="outline"
            disabled={pending}
            className="h-12 text-base"
            onClick={() => dialog.current?.close()}
          >
            취소
          </Button>
          <Button
            disabled={pending || counting}
            className="h-12 bg-destructive text-base text-white hover:bg-destructive/90"
            onClick={handleDelete}
          >
            {pending ? "삭제하는 중…" : "삭제하기"}
          </Button>
        </div>
      </dialog>
    </>
  );
}
