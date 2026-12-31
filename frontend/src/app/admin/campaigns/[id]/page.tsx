import { getFromBackend } from "@/lib/backend";
import type { Campaign, CampaignStats } from "@/lib/campaign";
import type { HtmlFileListItem } from "@/lib/html-file";
import { FlowHeader, type Step } from "../flow-header";
import { PageStep } from "../page-step";
import { CampaignHeader } from "./campaign-header";
import { FieldsStep } from "./fields-step";
import { StatsView } from "./stats-view";
import { TestStep } from "./test-step";

export default async function CampaignPage({
  params,
  searchParams,
}: PageProps<"/admin/campaigns/[id]">) {
  const { id } = await params;
  const campaign = await getFromBackend<Campaign>(`/campaigns/${id}`);

  if (!campaign.publishedAt) {
    return <Draft campaign={campaign} requested={(await searchParams).step} />;
  }
  const stats = await getFromBackend<CampaignStats>(`/stats/campaigns/${id}`);
  return (
    <>
      <CampaignHeader campaign={campaign} tab="stats" />
      <StatsView campaignId={id} stats={stats} />
    </>
  );
}

/** 작성 중인 캠페인은 한 번에 한 단계만 보여준다. 저장한 내용만 다음 단계로 넘어간다. */
async function Draft({ campaign, requested }: { campaign: Campaign; requested: unknown }) {
  const step: Step = requested === "page" ? "page" : "test";
  // 연락처나 이메일을 찾지 못했을 때와 운영자가 바꾸려고 할 때만 저장할 칸을 고른다.
  const choosing = requested === "fields" || !campaign.dedupField;
  return (
    <div className="mx-auto max-w-132">
      <FlowHeader step={step} campaignId={campaign.id} />
      {step === "page" && (
        <PageStep
          files={await getFromBackend<HtmlFileListItem[]>("/html-files")}
          initialFile={campaign.htmlFile}
          campaign={campaign}
        />
      )}
      {step === "test" &&
        (choosing ? <FieldsStep campaign={campaign} /> : <TestStep campaign={campaign} />)}
    </div>
  );
}
