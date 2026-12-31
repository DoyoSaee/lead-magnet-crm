import { ChevronDown, Info } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { type CampaignStats, CHANNELS } from "@/lib/campaign";
import { formatCount, formatRate } from "@/lib/format";
import { cn } from "@/lib/utils";

export function StatsView({
  campaignId,
  stats: { total, channels },
}: {
  campaignId: string;
  stats: CampaignStats;
}) {
  const converted = `${formatCount(total.visitors)}명 중 ${formatCount(total.convertedVisitors)}명이 신청했어요`;
  const most = Math.max(...channels.map((row) => row.submissions));

  return (
    <>
      {/* 폰에서는 신청과 전환율을 크게, 방문 수를 작게 한 묶음으로 보여준다. */}
      <dl className="mt-5 grid grid-cols-2 tabular-nums max-lg:gap-y-3 max-lg:rounded-2xl max-lg:bg-muted max-lg:p-4.5 lg:mt-7 lg:grid-cols-4 lg:gap-3">
        <SmallTile label="방문" value={total.visits} unit="회" note="페이지를 연 횟수" />
        <SmallTile label="방문자" value={total.visitors} unit="명" note="브라우저 기준" />
        <div className="lg:rounded-2xl lg:bg-muted lg:p-5">
          <dt className="text-sm font-medium lg:font-bold">신청</dt>
          <dd className="text-[2rem]/10 font-extrabold tracking-tight">
            {formatCount(total.submissions)}
            <span className="ml-0.5 text-base font-bold lg:hidden">건</span>
          </dd>
          <dd className="hidden text-sm text-muted-foreground lg:block">명단에 저장한 건수</dd>
        </div>
        <div className="text-primary lg:rounded-2xl lg:bg-secondary lg:p-5 lg:text-secondary-foreground">
          <dt className="text-sm font-medium lg:font-bold">전환율</dt>
          <dd className="text-[2rem]/10 font-extrabold tracking-tight">
            {formatRate(total.conversionRate)}
          </dd>
          <dd className="hidden text-sm lg:block">
            {total.visitors > 0 ? converted : "방문자가 오면 계산해요"}
          </dd>
        </div>
        {total.visitors > 0 && (
          <div className="order-last col-span-2 text-sm text-muted-foreground lg:hidden">
            <dt className="sr-only">신청한 방문자</dt>
            <dd>방문자 {converted}.</dd>
          </div>
        )}
      </dl>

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
                    {CHANNELS[row.channel].label}
                  </th>
                  <td className="py-4 pl-2 lg:px-4">{formatCount(row.visits)}</td>
                  <td className="py-4 pl-2 lg:px-4">{formatCount(row.visitors)}</td>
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
                        {formatCount(row.submissions)}
                      </span>
                    </span>
                  </td>
                  <td className="py-4 pl-2 font-bold lg:px-4">{formatRate(row.conversionRate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <details className="group/basis mt-3 text-sm text-muted-foreground">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 font-bold [&::-webkit-details-marker]:hidden">
          <Info className="size-4" aria-hidden />
          <span className="flex-1">숫자를 세는 기준</span>
          <ChevronDown className="size-4 group-open/basis:rotate-180" aria-hidden />
        </summary>
        <ul className="grid list-disc gap-1 pl-5">
          <li>방문은 신청 페이지가 열린 횟수예요. 새로 고침과 내가 연 것도 세요.</li>
          <li>방문자는 브라우저로 구분한 사람 수예요. 기기가 다르면 따로 세요.</li>
          <li>전환율은 신청한 방문자를 전체 방문자로 나눈 값이에요.</li>
          <li>
            한 사람이 여러 채널로 들어오면 채널마다 세지만 전체에서는 한 명이에요. 그래서 채널별
            방문자의 합이 전체보다 클 수 있어요.
          </li>
        </ul>
      </details>
    </>
  );
}

/** 폰에서는 한 줄로 작게, 넓은 화면에서는 다른 숫자와 같은 크기로 보인다. */
function SmallTile({
  label,
  value,
  unit,
  note,
}: {
  label: string;
  value: number;
  unit: string;
  note: string;
}) {
  return (
    <div className="max-lg:order-1 max-lg:flex max-lg:gap-2 max-lg:border-t max-lg:border-input/40 max-lg:pt-3 lg:rounded-2xl lg:bg-muted lg:p-5">
      <dt className="text-sm font-medium lg:font-bold">{label}</dt>
      <dd className="text-sm font-bold lg:text-[2rem]/10 lg:font-extrabold lg:tracking-tight">
        {formatCount(value)}
        <span className="lg:hidden">{unit}</span>
      </dd>
      <dd className="hidden text-sm text-muted-foreground lg:block">{note}</dd>
    </div>
  );
}
