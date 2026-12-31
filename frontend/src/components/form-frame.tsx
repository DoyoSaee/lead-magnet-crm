"use client";

import { useEffect, useRef } from "react";
import type { SubmittedValues } from "@/lib/campaign";

/** 서버가 받는 요청 크기(100KB)보다 조금 작게 잡는다. */
const MAX_BYTES = 95_000;

function readValues(data: unknown): SubmittedValues | null {
  if (typeof data !== "object" || data === null) return null;
  const { type, values } = data as { type?: unknown; values?: unknown };
  if (type !== "lead-form:submit" || typeof values !== "object" || values === null) return null;
  const valid = Object.values(values).every(
    (list) => Array.isArray(list) && list.every((item) => typeof item === "string"),
  );
  return valid ? (values as SubmittedValues) : null;
}

/** 등록한 HTML을 격리해서 띄우고, 제출한 입력값만 받는다. */
export function FormFrame({
  src,
  className,
  hidden = false,
  onSubmit,
  onTooLong,
}: {
  src: string;
  className?: string;
  /** 화면에 보이지 않게 띄워서 앱이 자동으로 확인할 때 쓴다. */
  hidden?: boolean;
  onSubmit: (values: SubmittedValues) => void;
  onTooLong?: () => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      // 격리된 문서의 출처는 "null"이라, 보낸 창이 이 iframe인지도 함께 확인한다.
      if (event.source !== frame.current?.contentWindow || event.origin !== "null") return;
      const values = readValues(event.data);
      if (!values) return;
      if (new Blob([JSON.stringify(values)]).size > MAX_BYTES) onTooLong?.();
      else onSubmit(values);
    }
    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [onSubmit, onTooLong]);

  return (
    <iframe
      ref={frame}
      src={src}
      title={hidden ? "" : "신청 폼"}
      aria-hidden={hidden}
      tabIndex={hidden ? -1 : undefined}
      sandbox="allow-scripts allow-forms"
      referrerPolicy="no-referrer"
      className={className}
    />
  );
}
