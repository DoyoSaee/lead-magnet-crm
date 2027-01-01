import Link from "next/link";
import { BackLink } from "@/components/back-link";
import { StatusBadge } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { type Campaign, periodOf, statusOf } from "@/lib/campaign";
import { formatDay } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ClosedButton } from "./closed-button";

const TABS = [
  { key: "stats", label: "성과", path: "" },
  { key: "submissions", label: "신청자", path: "/submissions" },
  { key: "links", label: "공유 링크", path: "/links" },
] as const;

/** 공개한 캠페인의 이름과 탭 */
export function CampaignHeader({
  campaign,
  tab,
}: {
  campaign: Campaign;
  tab: (typeof TABS)[number]["key"];
}) {
  return (
    <>
      <BackLink href="/admin">캠페인 목록</BackLink>
      <div className="md:flex md:items-center md:gap-4">
        <h1 className="min-w-0 text-[1.375rem] leading-tight font-extrabold tracking-tight break-words md:text-[1.75rem]">
          {campaign.name}
        </h1>
        <div className="mt-2 flex flex-1 flex-wrap items-center gap-3 md:mt-0">
          <StatusBadge status={statusOf(campaign)} />
          <span className="flex flex-1 flex-wrap gap-x-3 text-sm tabular-nums">
            <span className="font-medium">모집 {periodOf(campaign)}</span>
            <span className="text-muted-foreground">{formatDay(campaign.createdAt)} 생성</span>
          </span>
          <div className="flex flex-wrap gap-2 max-md:w-full max-md:*:flex-1">
            <Link
              href={`/admin/campaigns/${campaign.id}/edit`}
              className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4")}
            >
              수정하기
            </Link>
            <ClosedButton id={campaign.id} closed={campaign.closed} />
          </div>
        </div>
      </div>
      {campaign.startDate && statusOf(campaign) === "upcoming" && (
        <p role="status" className="mt-4 rounded-2xl bg-muted p-4 font-bold">
          {formatDay(campaign.startDate)}부터 신청을 받아요. 그전에 링크를 열면 시작일을 알려줘요.
        </p>
      )}
      {campaign.closed && (
        <p role="status" className="mt-4 rounded-2xl bg-muted p-4 font-bold">
          새 신청을 받지 않아요. 명단과 성과는 그대로 남아 있어요.
        </p>
      )}
      <nav
        aria-label="캠페인 메뉴"
        className="-mx-5 mt-3 grid grid-cols-3 border-b md:mx-0 md:mt-5 md:flex md:gap-6"
      >
        {TABS.map(({ key, label, path }) => (
          <Link
            key={key}
            href={`/admin/campaigns/${campaign.id}${path}`}
            aria-current={key === tab ? "page" : undefined}
            className={cn(
              "-mb-px grid h-12 place-content-center border-b-3 border-transparent text-muted-foreground md:px-5",
              key === tab && "border-foreground font-bold text-foreground",
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}
