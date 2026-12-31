"use client";

import { Check, Copy, ExternalLink } from "lucide-react";
import { useState } from "react";
import { ChannelLogo } from "@/components/channel-logo";
import { Button, buttonVariants } from "@/components/ui/button";
import { type Campaign, type Channel, CHANNELS } from "@/lib/campaign";
import { cn } from "@/lib/utils";

export function ChannelLinks({
  links,
  pageName,
}: {
  links: Campaign["links"];
  /** 글쓰기 창에 미리 채울 글. 방문자에게 보이는 페이지 제목을 쓴다. */
  pageName: string;
}) {
  // 마지막으로 누른 채널의 결과만 보여줘서 다른 주소를 복사한 것으로 착각하지 않게 한다.
  const [last, setLast] = useState<{ channel: Channel; ok: boolean } | null>(null);

  async function handleCopy(channel: Channel, url: string) {
    setLast(null);
    try {
      await navigator.clipboard.writeText(url);
      setLast({ channel, ok: true });
    } catch {
      setLast({ channel, ok: false });
    }
  }

  return (
    <section className="mt-6 max-w-2xl">
      <p>채널마다 링크가 달라요. 그래야 어디서 신청했는지 알 수 있어요.</p>
      <ul className="mt-2 divide-y">
        {links.map(({ channel, url }) => {
          const { label, guide, postUrl, needsCopy } = CHANNELS[channel];
          const result = last?.channel === channel ? last : null;
          return (
            <li key={channel} className="grid gap-3 py-5 sm:grid-cols-[minmax(0,1fr)_auto]">
              <div className="flex min-w-0 gap-3">
                <ChannelLogo channel={channel} />
                <div className="min-w-0">
                  <h2 className="font-bold">{label}</h2>
                  <a
                    href={url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm break-all underline underline-offset-4"
                  >
                    {url}
                  </a>
                  <p className="mt-1 text-sm text-muted-foreground">{guide}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 sm:flex sm:items-start">
                <Button
                  variant="secondary"
                  aria-label={`${label} 링크 복사`}
                  className={cn("h-11 px-4", result?.ok && "bg-success-soft text-success")}
                  onClick={() => handleCopy(channel, url)}
                >
                  {result?.ok ? <Check aria-hidden /> : <Copy aria-hidden />}
                  {result?.ok ? "복사됨" : "복사"}
                </Button>
                <a
                  href={postUrl(pageName, url)}
                  target="_blank"
                  rel="noreferrer"
                  aria-label={`${label}에 올리러 가기`}
                  className={cn(buttonVariants(), "h-11 px-4")}
                  onClick={() => needsCopy && handleCopy(channel, url)}
                >
                  올리러 가기 <ExternalLink aria-hidden />
                </a>
              </div>
              <p role="status" className="sr-only">
                {result?.ok && `${label} 링크를 복사했어요.`}
              </p>
              {result && !result.ok && (
                <p role="alert" className="text-sm font-medium text-destructive sm:col-span-2">
                  복사하지 못했어요. 주소를 길게 눌러 직접 복사해 주세요.
                </p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
