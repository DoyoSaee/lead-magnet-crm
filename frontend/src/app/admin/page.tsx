import Link from "next/link";
import { PageThumbnail } from "@/components/page-thumbnail";
import { buttonVariants } from "@/components/ui/button";
import { getFromBackend } from "@/lib/backend";
import type { CampaignSummary, Metrics } from "@/lib/campaign";
import { formatCount, formatDate, formatRate } from "@/lib/format";
import { cn } from "@/lib/utils";

export default async function CampaignListPage() {
  const [campaigns, stats] = await Promise.all([
    getFromBackend<CampaignSummary[]>("/campaigns"),
    getFromBackend<(Metrics & { campaignId: string })[]>("/stats/campaigns"),
  ]);
  const metricsOf = (id: string) => stats.find((row) => row.campaignId === id);
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">캠페인</h1>
        <Link href="/admin/campaigns/new" className={cn(buttonVariants(), "h-11 px-4")}>
          캠페인 만들기
        </Link>
      </div>
      {campaigns.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">
          아직 만든 캠페인이 없어요. 올려 둔 신청 페이지로 첫 캠페인을 만들어 보세요.
        </p>
      ) : (
        <ul className="mt-5 grid gap-6">
          {campaigns.map((campaign) => (
            <li key={campaign.id}>
              <Link href={`/admin/campaigns/${campaign.id}`} className="group flex gap-4">
                <PageThumbnail
                  src={`/api/campaigns/${campaign.id}/preview`}
                  scale={0.25}
                  className="h-32 w-24 shrink-0 group-hover:border-primary"
                />
                <span className="min-w-0 flex-1">
                  <span
                    className={cn(
                      "inline-block rounded-md px-2 py-0.5 text-xs font-bold",
                      campaign.publishedAt
                        ? "bg-secondary text-secondary-foreground"
                        : "bg-muted text-muted-foreground",
                    )}
                  >
                    {campaign.publishedAt ? "배포됨" : "작성 중"}
                  </span>
                  <span className="mt-1 line-clamp-2 font-bold break-words">{campaign.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {formatDate(campaign.createdAt)}
                  </span>
                  <CampaignMetrics metrics={metricsOf(campaign.id)} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function CampaignMetrics({ metrics }: { metrics?: Metrics }) {
  if (!metrics) return null;
  return (
    <span className="mt-2 block text-sm">
      <span className="text-lg font-extrabold text-primary tabular-nums">
        전환율 {formatRate(metrics.conversionRate)}
      </span>
      <span className="block text-muted-foreground tabular-nums">
        방문 {formatCount(metrics.visits)} · 방문자 {formatCount(metrics.visitors)} · 신청{" "}
        {formatCount(metrics.submissions)}
      </span>
    </span>
  );
}
