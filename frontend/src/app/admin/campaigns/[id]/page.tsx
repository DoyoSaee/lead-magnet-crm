import Link from "next/link";
import { getFromBackend } from "@/lib/backend";
import type { Campaign } from "@/lib/campaign";
import type { HtmlFileSummary } from "@/lib/html-file";
import { BasicsForm } from "../basics-form";
import { ChannelLinks } from "./channel-links";
import { DraftEditor } from "./draft-editor";

export default async function CampaignPage({ params }: PageProps<"/admin/campaigns/[id]">) {
  const { id } = await params;
  const campaign = await getFromBackend<Campaign>(`/campaigns/${id}`);
  return (
    <>
      <Link href="/admin" className="text-sm text-muted-foreground underline">
        캠페인
      </Link>
      <h1 className="mt-2 text-xl font-semibold break-words">{campaign.name}</h1>
      {campaign.publishedAt ? (
        <ChannelLinks links={campaign.links} />
      ) : (
        <Draft campaign={campaign} />
      )}
    </>
  );
}

async function Draft({ campaign }: { campaign: Campaign }) {
  const files = await getFromBackend<HtmlFileSummary[]>("/html-files");
  return (
    <div className="mt-6 grid gap-10">
      <section className="grid gap-3">
        <h2 className="font-semibold">1. 이름과 HTML</h2>
        <BasicsForm files={files} campaign={campaign} />
      </section>
      {/* HTML이 바뀌면 입력칸이 달라지므로 처음부터 다시 그린다. */}
      <DraftEditor key={campaign.htmlFile.id} campaign={campaign} />
    </div>
  );
}
