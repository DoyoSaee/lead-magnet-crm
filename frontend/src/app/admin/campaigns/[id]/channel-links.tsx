"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { type Campaign, type Channel, CHANNELS } from "@/lib/campaign";

export function ChannelLinks({ links }: { links: Campaign["links"] }) {
  const [copied, setCopied] = useState<Channel | null>(null);
  const [failed, setFailed] = useState(false);

  async function handleCopy(channel: Channel, url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(channel);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  return (
    <section className="mt-6">
      <h2 className="text-lg font-bold">배포 링크</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        채널마다 다른 링크입니다. 이름이 같은 채널에 올려야 성과가 정확하게 나뉩니다.
      </p>
      {failed && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          복사하지 못했습니다. 주소를 길게 눌러 직접 복사해 주세요.
        </p>
      )}
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {links.map(({ channel, url }) => {
          const { label, guide } = CHANNELS[channel];
          return (
            <li key={channel} className="grid gap-2 rounded-xl border p-4">
              <h3 className="text-lg font-semibold">{label}</h3>
              <p className="text-sm break-all">{url}</p>
              <p className="text-sm text-muted-foreground">{guide}</p>
              <Button
                variant="outline"
                className="mt-1 h-11 w-full"
                onClick={() => handleCopy(channel, url)}
              >
                {copied === channel ? "복사했습니다" : `${label} 링크 복사`}
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
