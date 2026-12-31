import Link from "next/link";
import type { Campaign } from "@/lib/campaign";
import { cn } from "@/lib/utils";

const TABS = [
  { key: "stats", label: "성과", path: "" },
  { key: "submissions", label: "신청자", path: "/submissions" },
  { key: "links", label: "공유 링크", path: "/links" },
] as const;

/** 캠페인 이름과, 배포한 뒤에 보이는 탭 */
export function CampaignHeader({
  campaign,
  tab,
}: {
  campaign: Campaign;
  tab?: (typeof TABS)[number]["key"];
}) {
  return (
    <>
      <Link href="/admin" className="text-sm text-muted-foreground underline">
        캠페인
      </Link>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight break-words">{campaign.name}</h1>
      {tab && (
        <nav
          aria-label="캠페인 메뉴"
          className="-mx-4 mt-4 grid grid-cols-3 border-b md:mx-0 md:flex md:gap-8"
        >
          {TABS.map(({ key, label, path }) => (
            <Link
              key={key}
              href={`/admin/campaigns/${campaign.id}${path}`}
              aria-current={key === tab ? "page" : undefined}
              className={cn(
                "grid h-12 place-content-center border-b-3 border-transparent text-muted-foreground",
                key === tab && "border-foreground font-bold text-foreground",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
