"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { type Campaign, type Channel, CHANNELS } from "@/lib/campaign";
import { cn } from "@/lib/utils";

export function ChannelLinks({ links }: { links: Campaign["links"] }) {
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
    <section className="mt-6 max-w-xl">
      <p className="text-sm text-muted-foreground">
        이름에 맞는 채널에 올려 주세요. 어떤 링크로 들어왔는지에 따라 성과를 나눠요.
      </p>
      <ul className="mt-2 divide-y">
        {links.map(({ channel, url }) => {
          const { label, guide } = CHANNELS[channel];
          const result = last?.channel === channel ? last : null;
          return (
            <li key={channel} className="py-4">
              <div className="flex items-center gap-4">
                <div className="min-w-0 flex-1">
                  <h2 className="font-bold">{label}</h2>
                  <p className="text-sm break-all text-muted-foreground select-all">{url}</p>
                </div>
                <Button
                  variant="secondary"
                  aria-label={`${label} 링크 복사`}
                  className={cn("h-11 px-4", result?.ok && "bg-success-soft text-success")}
                  onClick={() => handleCopy(channel, url)}
                >
                  {result?.ok ? <Check aria-hidden /> : <Copy aria-hidden />}
                  {result?.ok ? "복사됨" : "복사"}
                </Button>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{guide}</p>
              <p role="status" className="sr-only">
                {result?.ok && `${label} 링크를 복사했어요.`}
              </p>
              {result && !result.ok && (
                <p role="alert" className="mt-1 text-sm font-medium text-destructive">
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
