"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { callApi, messageOf } from "@/lib/api-client";

export function DeleteButton({ id, name }: { id: string; name: string }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  async function handleClick() {
    if (!window.confirm(`'${name}'을(를) 삭제할까요? 되돌릴 수 없어요.`)) return;
    setPending(true);
    setError("");
    try {
      await callApi<void>(`/html-files/${id}`, "DELETE");
      router.replace("/admin/html");
      router.refresh();
    } catch (reason) {
      setError(messageOf(reason));
      setPending(false);
    }
  }

  return (
    <div className="grid gap-2">
      <Button
        variant="outline"
        disabled={pending}
        className="h-12 w-full text-destructive sm:w-fit sm:px-6"
        onClick={handleClick}
      >
        {pending ? "삭제하는 중…" : "이 신청 페이지 삭제"}
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
