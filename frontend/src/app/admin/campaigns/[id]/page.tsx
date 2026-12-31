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
  const step = stepOf(campaign, requested);
  return (
    <div className={step === "page" ? "mx-auto max-w-132" : undefined}>
      <FlowHeader step={step} campaignId={campaign.id} />
      {step === "page" && (
        <PageStep
          files={await getFromBackend<HtmlFileListItem[]>("/html-files")}
          initialFile={campaign.htmlFile}
          campaign={campaign}
        />
      )}
      {step === "fields" && <FieldsStep key={campaign.htmlFile.id} campaign={campaign} />}
      {step === "test" && <TestStep campaign={campaign} />}
    </div>
  );
}

function stepOf(campaign: Campaign, requested: unknown): Step {
  if (requested === "page" || requested === "fields") return requested;
  // 연락처나 이메일이 정해져야 테스트할 수 있다.
  if (!campaign.dedupField) return "fields";
  return requested === "test" || campaign.testedAt ? "test" : "fields";
}
