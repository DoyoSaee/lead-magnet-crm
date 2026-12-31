import Link from "next/link";
import { ChannelLogo } from "@/components/channel-logo";
import { buttonVariants } from "@/components/ui/button";
import { getFromBackend } from "@/lib/backend";
import {
  CHANNELS,
  type CampaignStats,
  type Channel,
  type Submission,
  type SubmissionPage,
} from "@/lib/campaign";
import { formatCount, formatDate, formatPhone } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CampaignHeader } from "../campaign-header";
import { getPublishedCampaign } from "../get-published-campaign";

export default async function SubmissionsPage({
  params,
  searchParams,
}: PageProps<"/admin/campaigns/[id]/submissions">) {
  const { id } = await params;
  const query = await searchParams;
  const requested = Number(query.page);
  const page = Number.isInteger(requested) && requested > 0 ? requested : 1;
  const channel = (Object.keys(CHANNELS) as Channel[]).find((key) => key === query.channel);
  const [campaign, result, stats] = await Promise.all([
    getPublishedCampaign(id),
    getFromBackend<SubmissionPage>(`/campaigns/${id}/submissions${hrefOf(page, channel)}`),
    getFromBackend<CampaignStats>(`/stats/campaigns/${id}`),
  ]);
  const lastPage = Math.max(1, Math.ceil(result.total / result.pageSize));

  return (
    <>
      <CampaignHeader campaign={campaign} tab="submissions" />
      {stats.total.submissions > 0 && (
        <nav aria-label="들어온 채널" className="mt-5 flex flex-wrap gap-2">
          <FilterLink selected={!channel} count={stats.total.submissions}>
            전체
          </FilterLink>
          {stats.channels.map((item) => (
            <FilterLink
              key={item.channel}
              channel={item.channel}
              selected={item.channel === channel}
              count={item.submissions}
            >
              {CHANNELS[item.channel].label}
            </FilterLink>
          ))}
        </nav>
      )}
      {result.items.length === 0 ? (
        <p className="mt-6 text-muted-foreground">
          {result.total > 0
            ? "이 쪽에는 신청이 없어요."
            : channel
              ? `${CHANNELS[channel].label}에서 들어온 신청은 아직 없어요.`
              : "아직 신청이 없어요. 공유 링크를 채널에 올려 주세요."}
        </p>
      ) : (
        <ul className="mt-4 divide-y border-y">
          {result.items.map((submission) => (
            <SubmissionItem key={submission.id} submission={submission} />
          ))}
        </ul>
      )}
      {(lastPage > 1 || page > lastPage) && (
        <nav aria-label="쪽 이동" className="mt-4 flex items-center justify-center gap-4 text-sm">
          {page > 1 && (
            <PageLink href={hrefOf(Math.min(page - 1, lastPage), channel)}>이전</PageLink>
          )}
          {page} / {lastPage}
          {page < lastPage && <PageLink href={hrefOf(page + 1, channel)}>다음</PageLink>}
        </nav>
      )}
    </>
  );
}

const hrefOf = (page: number, channel?: Channel) =>
  `?${new URLSearchParams({ page: String(page), ...(channel && { channel }) })}`;

function FilterLink({
  channel,
  selected,
  count,
  children,
}: {
  channel?: Channel;
  selected: boolean;
  count: number;
  children: string;
}) {
  return (
    <Link
      href={hrefOf(1, channel)}
      aria-current={selected ? "page" : undefined}
      className={cn(
        "flex h-11 items-center gap-1.5 rounded-full bg-muted pr-3.5 text-sm font-bold tabular-nums",
        channel ? "pl-2" : "pl-3.5",
        selected && "bg-foreground text-background",
      )}
    >
      {channel && <ChannelLogo channel={channel} small />}
      {children} {formatCount(count)}
    </Link>
  );
}

function PageLink({ href, children }: { href: string; children: string }) {
  return (
    <Link href={href} className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4")}>
      {children}
    </Link>
  );
}

function SubmissionItem({ submission }: { submission: Submission }) {
  const { name, phone, email, extra, channel, createdAt } = submission;
  return (
    <li className="grid gap-2 py-4 text-sm">
      <div className="flex items-start justify-between gap-3">
        <p className="min-w-0 text-base font-bold break-words">{name ?? "이름 없음"}</p>
        <span className="flex shrink-0 items-center gap-1.5 font-bold">
          <ChannelLogo channel={channel} small />
          {CHANNELS[channel].label}
        </span>
      </div>
      <p className="flex flex-wrap gap-x-4 gap-y-1 break-all">
        {phone && (
          <a href={`tel:${phone}`} className="underline">
            {formatPhone(phone)}
          </a>
        )}
        {email && (
          <a href={`mailto:${email}`} className="underline">
            {email}
          </a>
        )}
      </p>
      {extra.length > 0 && (
        <dl className="grid gap-1">
          {extra.map(({ label, values }, index) => (
            <div key={index} className="grid grid-cols-[7rem_1fr] gap-2">
              <dt className="line-clamp-2 text-muted-foreground">{label}</dt>
              <dd className="min-w-0 break-words whitespace-pre-wrap">{values.join(", ")}</dd>
            </div>
          ))}
        </dl>
      )}
      <p className="text-muted-foreground">{formatDate(createdAt)}</p>
    </li>
  );
}
