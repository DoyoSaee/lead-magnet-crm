"use client";

import { Check } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { FormFrame } from "@/components/form-frame";
import { Button } from "@/components/ui/button";
import { callApi, messageOf } from "@/lib/api-client";
import type { SubmittedValues } from "@/lib/campaign";
import { forgetVisit, openVisit } from "@/lib/visit";

type Status = "ready" | "sending" | "done";

export function PublicForm({ slug }: { slug: string }) {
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
    }).catch((reason) => {
      visit.current = null;
      // 쿠키만 지워져 방문자가 달라졌을 수 있다. 새로 고치면 새 방문으로 시작한다.
      forgetVisit(slug);
      throw reason;
    });
    return visit.current;
  }, [slug]);

  useEffect(() => {
    // 미리 불러오기만 하고 보지 않은 페이지는 방문으로 세지 않는다.
    function recordWhenVisible() {
      if (document.visibilityState !== "visible") return;
      document.removeEventListener("visibilitychange", recordWhenVisible);
      recordVisit().catch(() => {
        // 신청할 때 다시 기록하므로 여기서는 알리지 않는다.
      });
    }
    document.addEventListener("visibilitychange", recordWhenVisible);
    recordWhenVisible();
    return () => document.removeEventListener("visibilitychange", recordWhenVisible);
  }, [recordVisit]);

  const handleSubmit = useCallback(
    async (values: SubmittedValues) => {
      if (sending.current) return;
      sending.current = true;
      setStatus("sending");
      setError("");
      try {
        await recordVisit();
        await callApi<void>(`/public/forms/${slug}/submissions`, "POST", {
          visitId: visitId.current,
          values,
        });
        setStatus("done");
      } catch (reason) {
        setError(messageOf(reason));
        setStatus("ready");
      }
      sending.current = false;
    },
    [recordVisit, slug],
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
        src={`/api/public/forms/${slug}/page`}
        onSubmit={handleSubmit}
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
