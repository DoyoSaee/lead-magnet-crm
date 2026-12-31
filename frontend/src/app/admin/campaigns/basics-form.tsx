"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { NativeSelect } from "@/components/native-select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { callApi, messageOf } from "@/lib/api-client";
import type { Campaign } from "@/lib/campaign";
import type { HtmlFileSummary } from "@/lib/html-file";

/** 캠페인 이름과 HTML. campaign이 있으면 수정하고 없으면 새로 만든다. */
export function BasicsForm({ files, campaign }: { files: HtmlFileSummary[]; campaign?: Campaign }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const body = { name: form.get("name"), htmlFileId: form.get("htmlFileId") };
    setPending(true);
    setMessage("");
    try {
      if (campaign) {
        await callApi(`/campaigns/${campaign.id}`, "PUT", body);
        setMessage("저장했어요.");
        router.refresh();
      } else {
        const { id } = await callApi<Campaign>("/campaigns", "POST", body);
        router.push(`/admin/campaigns/${id}`);
        return;
      }
    } catch (error) {
      setMessage(messageOf(error));
    }
    setPending(false);
  }

  return (
    <form onSubmit={handleSubmit} className="grid gap-4">
      <div className="grid gap-2">
        <Label htmlFor="name">캠페인 이름</Label>
        <Input
          id="name"
          name="name"
          defaultValue={campaign?.name}
          placeholder="예: 1월 식단표 이벤트"
          maxLength={100}
          required
          className="h-11"
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="htmlFileId">신청 페이지</Label>
        <NativeSelect
          id="htmlFileId"
          name="htmlFileId"
          defaultValue={campaign?.htmlFile.id ?? files[0]?.id}
          required
        >
          {files.map((file) => (
            <option key={file.id} value={file.id}>
              {file.name}
            </option>
          ))}
        </NativeSelect>
        {campaign && (
          <p className="text-sm text-muted-foreground">
            신청 페이지를 바꾸면 아래 2번과 3번을 다시 해야 해요.
          </p>
        )}
      </div>
      <Button
        type="submit"
        variant={campaign ? "outline" : "default"}
        disabled={pending}
        className="h-12 w-full text-base sm:w-fit sm:px-6"
      >
        {pending ? "저장하는 중…" : campaign ? "저장" : "다음"}
      </Button>
      <p role="status" className="text-sm empty:hidden">
        {message}
      </p>
    </form>
  );
}
