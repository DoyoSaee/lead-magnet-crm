import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { getFromBackend } from "@/lib/backend";
import type { CampaignSummary } from "@/lib/campaign";
import { formatDate } from "@/lib/format";
import { cn } from "@/lib/utils";

export default async function CampaignListPage() {
  const campaigns = await getFromBackend<CampaignSummary[]>("/campaigns");
  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">캠페인</h1>
        <Link href="/admin/campaigns/new" className={cn(buttonVariants(), "h-11 px-4")}>
          캠페인 만들기
        </Link>
      </div>
      {campaigns.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">
          아직 만든 캠페인이 없습니다. 등록한 HTML로 첫 캠페인을 만들어 주세요.
        </p>
      ) : (
        <ul className="mt-4 divide-y rounded-xl border">
          {campaigns.map((campaign) => (
            <li key={campaign.id}>
              <Link
                href={`/admin/campaigns/${campaign.id}`}
                className="flex items-center justify-between gap-3 p-4 hover:bg-muted"
              >
                <span className="min-w-0">
                  <span className="block font-medium break-words">{campaign.name}</span>
                  <span className="text-sm text-muted-foreground">
                    {formatDate(campaign.createdAt)}
                  </span>
                </span>
                <span
                  className={cn(
                    "shrink-0 rounded-full px-2.5 py-1 text-xs font-medium",
                    campaign.publishedAt
                      ? "bg-emerald-100 text-emerald-900"
                      : "bg-secondary text-secondary-foreground",
                  )}
                >
                  {campaign.publishedAt ? "배포됨" : "작성 중"}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
