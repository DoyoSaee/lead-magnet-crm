"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { FormFrame } from "@/components/form-frame";
import { Button } from "@/components/ui/button";
import { ApiError, callApi, messageOf } from "@/lib/api-client";
import type { SubmittedValues } from "@/lib/campaign";
import { forgetVisit, openVisit } from "@/lib/visit";

type Status = "ready" | "sending" | "done";

/** pageId는 지금 보여주는 페이지다. 신청을 이 페이지의 질문으로 확인하게 한다. */
export function PublicForm({ slug, pageId }: { slug: string; pageId: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<Status>("ready");
  const [error, setError] = useState("");
  const visitId = useRef<string | null>(null);
  const visit = useRef<Promise<void> | null>(null);
  const sending = useRef(false);

  /** 방문을 한 번 기록한다. 실패하면 다음에 같은 방문 ID로 다시 보낸다. */
  const recordVisit = useCallback(() => {
    visitId.current ??= openVisit(slug);
    visit.current ??= callApi<void>(`/public/forms/${slug}/visits`, "POST", {
      visitId: visitId.current,
      pageId,
    }).catch((reason) => {
      visit.current = null;
      throw reason;
    });
    return visit.current;
  }, [slug, pageId]);

  /**
   * 방문을 기록하고 이어서 할 일을 한다. 쿠키가 바뀌어 방문자가 어긋나거나
   * 지난 방문 뒤에 페이지가 바뀌었으면(409) 새 방문으로 한 번만 다시 한다.
   */
  const withVisit = useCallback(
    async (action?: () => Promise<void>) => {
      const run = async () => {
        await recordVisit();
        await action?.();
      };
      const first = run();
      const firstId = visitId.current;
      try {
        await first;
      } catch (reason) {
        if (!(reason instanceof ApiError && reason.status === 409)) throw reason;
        // 먼저 끝난 다른 호출이 이미 새 방문을 만들었으면 그 방문을 쓴다.
        if (visitId.current === firstId) {
          forgetVisit(slug);
          visitId.current = null;
          visit.current = null;
        }
        await run();
      }
    },
    [recordVisit, slug],
  );

  useEffect(() => {
    // 미리 불러오기만 하고 보지 않은 페이지는 방문으로 세지 않는다.
    function recordWhenVisible() {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", recordWhenVisible);
      withVisit().catch((reason) => {
        // 새 방문으로도 어긋나면 여는 사이에 페이지가 바뀐 것이다. 바뀐 페이지를 보여준다.
        if (reason instanceof ApiError && reason.status === 409) router.refresh();
        // 다른 오류는 신청할 때 다시 기록하므로 여기서는 알리지 않는다.
      });
    }
    document.addEventListener("visibilitychange", recordWhenVisible);
    recordWhenVisible();
    return () => document.removeEventListener("visibilitychange", recordWhenVisible);
  }, [withVisit, router]);

  const handleSubmit = useCallback(
    async (values: SubmittedValues) => {
      if (sending.current) return;
      sending.current = true;
      setStatus("sending");
      setError("");
      try {
        await withVisit(() =>
          callApi<void>(`/public/forms/${slug}/submissions`, "POST", {
            visitId: visitId.current,
            values,
          }),
        );
        setStatus("done");
      } catch (reason) {
        setError(messageOf(reason));
        setStatus("ready");
      }
      sending.current = false;
    },
    [withVisit, slug],
  );

  const handleTooLong = useCallback(
    () => setError("적은 내용이 너무 길어요. 줄여서 다시 신청해 주세요."),
    [],
  );

  if (status === "done") {
    return (
      <main className="grid min-h-dvh place-content-center gap-2 p-6 text-center" role="status">
        <span className="mx-auto mb-2 grid size-16 place-content-center rounded-full bg-primary text-primary-foreground">
          <Check className="size-8" strokeWidth={3} aria-hidden />
        </span>
        <h1 className="text-2xl font-extrabold tracking-tight">신청이 완료되었어요</h1>
        <p className="text-muted-foreground">신청해 주셔서 고마워요.</p>
      </main>
    );
  }

  return (
    <main className="relative h-dvh">
      <FormFrame
        src={`/api/public/forms/${slug}/page?pageId=${pageId}`}
        onSubmit={handleSubmit}
        onTooLong={handleTooLong}
        className="block size-full border-0"
      />
      {status === "sending" && (
        <div
          role="status"
          className="absolute inset-0 grid place-content-center bg-background/80 font-medium"
        >
          신청하는 중…
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="absolute inset-x-4 bottom-4 mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl border border-destructive bg-background p-4 shadow-lg"
        >
          <p className="text-sm font-medium text-destructive">{error}</p>
          <Button variant="outline" className="h-11 shrink-0" onClick={() => setError("")}>
            닫기
          </Button>
        </div>
      )}
    </main>
  );
}
