import { type CampaignStats, CHANNELS } from "@/lib/campaign";
import { formatCount, formatRate } from "@/lib/format";

export function StatsView({ stats: { total, channels } }: { stats: CampaignStats }) {
  const tiles = [
    ["방문", formatCount(total.visits)],
    ["방문자", formatCount(total.visitors)],
    ["신청", formatCount(total.submissions)],
    ["전환율", formatRate(total.conversionRate)],
  ];

  return (
    <>
      <dl className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {tiles.map(([label, value]) => (
          <div
            key={label}
            className="rounded-xl bg-muted p-4 last:bg-secondary last:text-secondary-foreground"
          >
            <dt className="text-sm">{label}</dt>
            <dd className="mt-1 text-2xl font-extrabold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <section className="mt-8">
        <h2 className="text-lg font-bold">채널별 성과</h2>
        <div className="mt-3 overflow-x-auto rounded-xl border">
          <table className="w-full text-right text-sm tabular-nums">
            <thead className="bg-muted text-muted-foreground">
              <tr>
                <th scope="col" className="p-3 text-left font-medium">
                  채널
                </th>
                {["방문", "방문자", "신청", "전환율"].map((label) => (
                  <th key={label} scope="col" className="py-3 pr-3 font-medium whitespace-nowrap">
                    {label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y">
              {channels.map((row) => (
                <tr key={row.channel}>
                  <th scope="row" className="p-3 text-left font-medium whitespace-nowrap">
                    {CHANNELS[row.channel].label}
                  </th>
                  <td className="py-3 pr-3">{formatCount(row.visits)}</td>
                  <td className="py-3 pr-3">{formatCount(row.visitors)}</td>
                  <td className="py-3 pr-3">{formatCount(row.submissions)}</td>
                  <td className="py-3 pr-3 font-bold text-primary">
                    {formatRate(row.conversionRate)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <details className="mt-4 text-sm text-muted-foreground">
        <summary className="cursor-pointer py-2">숫자를 세는 기준</summary>
        <ul className="grid list-disc gap-1 pl-5">
          <li>방문은 신청 페이지가 열린 횟수입니다. 새로 고침도 셉니다.</li>
          <li>방문자는 브라우저로 구분한 사람 수입니다. 기기가 다르면 따로 셉니다.</li>
          <li>전환율은 신청한 방문자를 전체 방문자로 나눈 값입니다.</li>
          <li>
            한 사람이 여러 채널로 들어오면 채널마다 세지만 전체에서는 한 명입니다. 그래서 채널별
            방문자의 합이 전체보다 클 수 있습니다.
          </li>
        </ul>
      </details>
    </>
  );
}
