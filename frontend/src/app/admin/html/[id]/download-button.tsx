"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { messageOf } from "@/lib/api-client";
import { downloadHtml } from "@/lib/download-html";

export function DownloadButton({ id, name }: { id: string; name: string }) {
  const [error, setError] = useState("");
  return (
    <>
      <Button
        variant="outline"
        className="h-12 w-full text-base sm:w-fit sm:px-6"
        onClick={() => {
          setError("");
          downloadHtml([{ id, name }]).catch((reason) => setError(messageOf(reason)));
        }}
      >
        <Download aria-hidden /> HTML 다운로드
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
    </>
  );
}
