import { ChevronDown, Info } from "lucide-react";
import Link from "next/link";
import { ChannelLogo } from "@/components/channel-logo";
import { buttonVariants } from "@/components/ui/button";
import { type CampaignStats, CHANNELS, type Metrics } from "@/lib/campaign";
import { formatCount, formatDay, formatRate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function StatsView({
  campaignId,
  stats: { total, channels },
  pageChangedAt,
}: {
  campaignId: string;
  stats: CampaignStats;
  pageChangedAt: string | null;
}) {
  const most = Math.max(...channels.map((row) => row.submissions));

  return (
    <>
      {total.visits > 0 && (
        <p className="mt-6 text-xl font-bold tracking-tight md:text-2xl">{summarize(total)}</p>
      )}
      <dl className="mt-4 grid grid-cols-2 gap-2 tabular-nums lg:grid-cols-4 lg:gap-3">
        <Tile label="방문" value={formatCount(total.visits)} unit="번" note="링크로 찾아온 횟수" />
        <Tile
          label="방문자"
          value={formatCount(total.visitors)}
          unit="명"
          note="여러 번 와도 한 명"
        />
        <Tile
          label="신청"
          value={formatCount(total.submissions)}
          unit="건"
          note="명단에 저장된 신청"
        />
        <Tile
          label="전환율"
          value={formatRate(total.conversionRate)}
          note="방문자 중 신청한 비율"
          highlighted
        />
      </dl>
      {total.submissions > total.convertedVisitors && (
        <p className="mt-3">한 기기에서 여러 번 신청하면 방문자는 1명, 신청은 여러 건으로 세요.</p>
      )}
      {pageChangedAt && total.visits > 0 && (
        <p className="mt-3">
          {formatDay(pageChangedAt)}에 페이지를 고쳤어요. 성과는 고치기 전과 후를 합친 숫자예요.
        </p>
      )}

      {total.visits === 0 && (
        <div className="mt-6 grid justify-items-start gap-3">
          <p>아직 방문이 없어요. 링크를 채널에 올리면 여기에 성과가 쌓여요.</p>
          <Link
            href={`/admin/campaigns/${campaignId}/links`}
            className={cn(buttonVariants(), "h-12 px-5 text-base")}
          >
            공유 링크 보기
          </Link>
        </div>
      )}

      <section className="mt-7">
        <div className="flex items-baseline justify-between gap-3">
          <h2 className="text-lg font-bold">채널별 성과</h2>
          <p className="text-sm text-muted-foreground">공개 후 누적</p>
        </div>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-right text-sm tabular-nums lg:text-base">
            <thead className="border-b text-sm text-muted-foreground lg:bg-muted">
              <tr>
                <th scope="col" className="py-2.5 text-left font-medium lg:px-4">
                  채널
                </th>
                {["방문", "방문자", "신청", "전환율"].map((label) => (
                  <th
                    key={label}
                    scope="col"
                    className="py-2.5 pl-2 font-medium whitespace-nowrap lg:px-4"
                  >
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y border-b">
              {channels.map((row) => (
                <tr key={row.channel}>
                  <th scope="row" className="py-4 text-left font-bold whitespace-nowrap lg:px-4">
                    <span className="flex items-center gap-2.5">
                      <ChannelLogo channel={row.channel} small />
                      {CHANNELS[row.channel].label}
                    </span>
                  </th>
                  <td className="py-4 pl-2 lg:px-4">{formatCount(row.visits)}번</td>
                  <td className="py-4 pl-2 lg:px-4">{formatCount(row.visitors)}명</td>
                  <td className="py-4 pl-2 lg:px-4">
                    <span className="flex items-center justify-end gap-3">
                      {/* 막대는 신청이 가장 많은 채널을 꽉 찬 길이로 둔다. */}
                      <span
                        aria-hidden
                        className="hidden h-1.5 w-32 overflow-hidden rounded-full bg-border lg:block"
                      >
                        <span
                          className="block h-full rounded-full bg-primary"
                          style={{ width: `${most && (row.submissions / most) * 100}%` }}
                        />
                      </span>
                      <span
                        className={cn(
                          "lg:min-w-10 lg:font-bold",
                          most > 0 && row.submissions === most && "font-bold text-primary",
                        )}
                      >
                        {formatCount(row.submissions)}건
                      </span>
                    </span>
                  </td>
                  <td className="py-4 pl-2 font-bold lg:px-4">{formatRate(row.conversionRate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {channels.reduce((sum, row) => sum + row.visitors, 0) > total.visitors && (
          <p className="mt-3 text-sm">
            한 사람이 여러 채널로 들어오면 채널마다 한 명씩 세요. 그래서 더하면 전체보다 많아요.
          </p>
        )}
      </section>

      <details className="group/basis mt-3 text-sm text-muted-foreground">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-bold [&::-webkit-details-marker]:hidden">
          <Info className="size-4" aria-hidden />
          <span className="flex-1">숫자를 세는 기준</span>
          <ChevronDown className="size-4 group-open/basis:rotate-180" aria-hidden />
        </summary>
        <ul className="grid list-disc gap-1 pl-5">
          <li>
            방문은 신청 페이지를 찾아온 횟수예요. 30분 안에 다시 열거나 새로 고치면 한 번으로 세요.
            그사이 페이지를 고쳤으면 따로 세요. 내가 연 것도 세요.
          </li>
          <li>방문자는 브라우저로 구분한 사람 수예요. 기기가 다르거나 시크릿 창이면 따로 세요.</li>
          <li>전환율은 신청한 방문자를 전체 방문자로 나눈 값이에요.</li>
        </ul>
      </details>
    </>
  );
}

/** 숫자를 한 문장으로 풀어서 보여준다. */
function summarize({ visits, visitors, convertedVisitors }: Metrics) {
  const visited = `${formatCount(visitors)}명이 ${formatCount(visits)}번 찾아왔고,`;
  return convertedVisitors > 0
    ? `${visited} 그중 ${formatCount(convertedVisitors)}명이 신청했어요.`
    : `${visited} 아직 신청은 없어요.`;
}

function Tile({
  label,
  value,
  unit,
  note,
  highlighted = false,
}: {
  label: string;
  value: string;
  unit?: string;
  note: string;
  highlighted?: boolean;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl bg-muted p-4 lg:p-5",
        highlighted && "bg-secondary text-secondary-foreground",
      )}
    >
      <dt className="font-bold">{label}</dt>
      <dd className="mt-1 text-[2rem]/10 font-extrabold tracking-tight">
        {value}
        {unit && <span className="ml-0.5 text-lg font-bold">{unit}</span>}
      </dd>
      <dd className="mt-1 text-sm">{note}</dd>
    </div>
  );
}
