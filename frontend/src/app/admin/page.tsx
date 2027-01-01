import { Archive, ArrowRight, ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { PageThumbnail } from "@/components/page-thumbnail";
import { StatusBadge } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { getFromBackend } from "@/lib/backend";
import { type CampaignSummary, type Metrics, periodOf, statusOf } from "@/lib/campaign";
import { formatCount, formatDay, formatRate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ClosedButton } from "./campaigns/[id]/closed-button";
import { DeleteCampaign } from "./delete-campaign";

const FILTERS = [
  { key: undefined, label: "전체", matches: () => true },
  {
    key: "upcoming",
    label: "모집 예정",
    matches: (c: CampaignSummary) => statusOf(c) === "upcoming",
  },
  {
    key: "published",
    label: "공개 중",
    matches: (c: CampaignSummary) => statusOf(c) === "published",
  },
  { key: "draft", label: "작성 중", matches: (c: CampaignSummary) => statusOf(c) === "draft" },
  { key: "closed", label: "모집 끝남", matches: (c: CampaignSummary) => statusOf(c) === "closed" },
];

export default async function CampaignListPage({ searchParams }: PageProps<"/admin">) {
  const { status } = await searchParams;
  const [campaigns, stats] = await Promise.all([
    getFromBackend<CampaignSummary[]>("/campaigns"),
    getFromBackend<(Metrics & { campaignId: string })[]>("/stats/campaigns"),
  ]);
  const filter = FILTERS.find(({ key }) => key === status) ?? FILTERS[0];
  const shown = campaigns.filter(filter.matches);

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[1.625rem] leading-tight font-extrabold tracking-tight md:text-[1.75rem]">
          캠페인
        </h1>
        <Link href="/admin/campaigns/new" className={cn(buttonVariants(), "h-11 px-4")}>
          <Plus aria-hidden />
          캠페인 만들기
        </Link>
      </div>

      {campaigns.length === 0 ? (
        <p className="mt-6 text-muted-foreground">AI가 만든 파일 하나로 신청을 받아 보세요.</p>
      ) : (
        <>
          <nav aria-label="캠페인 상태" className="mt-4 flex flex-wrap gap-2">
            {FILTERS.filter(
              ({ key, matches }) =>
                (key !== "closed" && key !== "upcoming") || campaigns.some(matches),
            ).map(({ key, label, matches }) => (
              <Link
                key={label}
                href={key ? `/admin?status=${key}` : "/admin"}
                aria-current={key === filter.key ? "page" : undefined}
                className={cn(
                  "grid h-11 place-content-center rounded-full bg-muted px-3.5 text-sm font-bold tabular-nums",
                  key === filter.key && "bg-foreground text-background",
                )}
              >
                {label} {campaigns.filter(matches).length}
              </Link>
            ))}
          </nav>
          {shown.length === 0 && (
            <p className="mt-6 text-muted-foreground">{filter.label}인 캠페인이 없어요.</p>
          )}
          <ul className="mt-4 grid gap-3">
            {shown.map((campaign) => (
              <CampaignRow
                key={campaign.id}
                campaign={campaign}
                metrics={stats.find((row) => row.campaignId === campaign.id)}
              />
            ))}
          </ul>
        </>
      )}

      <Link
        href="/admin/html"
        className="mt-6 flex items-center gap-3 rounded-2xl bg-muted p-4 md:hidden"
      >
        <Archive className="size-6" aria-hidden />
        <span className="flex-1">
          <span className="block text-sm font-bold">페이지 보관함</span>
          <span className="block text-sm text-muted-foreground">
            올려 둔 신청 페이지를 다시 써요.
          </span>
        </span>
        <ChevronRight className="size-5" aria-hidden />
      </Link>
    </>
  );
}

function CampaignRow({ campaign, metrics }: { campaign: CampaignSummary; metrics?: Metrics }) {
  const { id, name, publishedAt, closed, createdAt } = campaign;
  const period = periodOf(campaign);
  return (
    <li className="rounded-2xl border has-[a:hover]:bg-muted md:flex md:items-center">
      <Link
        href={`/admin/campaigns/${id}`}
        className="flex min-w-0 flex-1 items-center gap-4 rounded-2xl p-4"
      >
        <PageThumbnail
          src={`/api/campaigns/${id}/preview`}
          scale={0.22}
          className="h-26.5 w-21 shrink-0"
        />
        <span className="grid min-w-0 flex-1 gap-1.5">
          <span className="flex items-center gap-2">
            <StatusBadge status={statusOf(campaign)} />
            <span className="text-xs text-muted-foreground tabular-nums">
              {formatDay(createdAt)} 생성
            </span>
          </span>
          <span className="line-clamp-2 font-bold break-words">{name}</span>
          {period && <span className="text-sm font-medium tabular-nums">모집 {period}</span>}
          {publishedAt ? (
            <>
              {metrics && (
                <span className="flex flex-wrap gap-x-3 text-sm font-bold tabular-nums">
                  <span>신청 {formatCount(metrics.submissions)}건</span>
                  <span className="text-primary">전환율 {formatRate(metrics.conversionRate)}</span>
                </span>
              )}
              <span className="flex items-center gap-1 text-sm text-muted-foreground">
                성과 보기 <ChevronRight className="size-4" aria-hidden />
              </span>
            </>
          ) : (
            <span className="flex items-center gap-1.5 text-sm font-bold text-primary">
              이어서 만들기 <ArrowRight className="size-4" aria-hidden />
            </span>
          )}
        </span>
      </Link>
      <div className="flex flex-wrap gap-2 px-4 pb-4 md:py-4 [&>button]:flex-1 md:[&>button]:flex-none [&>p]:basis-full">
        {publishedAt && <ClosedButton id={id} name={name} closed={closed} />}
        <DeleteCampaign
          id={id}
          name={name}
          status={statusOf(campaign)}
          submissions={metrics?.submissions ?? 0}
        />
      </div>
    </li>
  );
}
