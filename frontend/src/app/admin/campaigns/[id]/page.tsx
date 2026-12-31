import { getFromBackend } from "@/lib/backend";
import type { Campaign, CampaignStats } from "@/lib/campaign";
import type { HtmlFileSummary } from "@/lib/html-file";
import { BasicsForm } from "../basics-form";
import { CampaignHeader } from "./campaign-header";
import { DraftEditor } from "./draft-editor";
import { StatsView } from "./stats-view";

export default async function CampaignPage({ params }: PageProps<"/admin/campaigns/[id]">) {
  const { id } = await params;
  const campaign = await getFromBackend<Campaign>(`/campaigns/${id}`);
  if (!campaign.publishedAt) return <Draft campaign={campaign} />;

  const stats = await getFromBackend<CampaignStats>(`/stats/campaigns/${id}`);
  return (
    <>
      <CampaignHeader campaign={campaign} tab="stats" />
      <StatsView stats={stats} />
    </>
  );
}

async function Draft({ campaign }: { campaign: Campaign }) {
  const files = await getFromBackend<HtmlFileSummary[]>("/html-files");
  return (
    <>
      <CampaignHeader campaign={campaign} />
      <div className="mt-6 grid gap-10">
        <section className="grid gap-3">
          <h2 className="text-lg font-bold">1. 이름과 신청 페이지</h2>
          <BasicsForm files={files} campaign={campaign} />
        </section>
        {/* HTML이 바뀌면 입력칸이 달라지므로 처음부터 다시 그린다. */}
        <DraftEditor key={campaign.htmlFile.id} campaign={campaign} />
      </div>
    </>
  );
}
