"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { callApi, messageOf } from "@/lib/api-client";

/** 새 신청만 막거나 다시 받는다. 되돌릴 수 있어서 따로 묻지 않는다. */
export function ClosedButton({
  id,
  name,
  closed,
}: {
  id: string;
  /** 여러 캠페인이 함께 보이는 목록에서 어느 캠페인의 버튼인지 읽어 준다. */
  name?: string;
  closed: boolean;
}) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const label = closed ? "다시 모집하기" : "모집 끝내기";

  async function handleClick() {
    setPending(true);
    setError("");
    try {
      await callApi(`/campaigns/${id}/closed`, "PUT", { closed: !closed });
      router.refresh();
    } catch (reason) {
      setError(messageOf(reason));
    }
    setPending(false);
  }

  return (
    <>
      {error && (
        <p role="alert" className="text-sm font-medium text-destructive">
          {error}
        </p>
      )}
      <Button
        variant="outline"
        disabled={pending}
        aria-label={name && `${name} ${label}`}
        className="h-11 px-4"
        onClick={handleClick}
      >
        {label}
      </Button>
    </>
  );
}
