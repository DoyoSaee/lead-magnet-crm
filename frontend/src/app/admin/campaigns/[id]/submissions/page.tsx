import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { getFromBackend } from "@/lib/backend";
import { CHANNELS, type Submission, type SubmissionPage } from "@/lib/campaign";
import { formatCount, formatDate, formatPhone } from "@/lib/format";
import { cn } from "@/lib/utils";
import { CampaignHeader } from "../campaign-header";
import { getPublishedCampaign } from "../get-published-campaign";

export default async function SubmissionsPage({
  params,
  searchParams,
}: PageProps<"/admin/campaigns/[id]/submissions">) {
  const { id } = await params;
  const requested = Number((await searchParams).page);
  const page = Number.isInteger(requested) && requested > 0 ? requested : 1;
  const [campaign, result] = await Promise.all([
    getPublishedCampaign(id),
    getFromBackend<SubmissionPage>(`/campaigns/${id}/submissions?page=${page}`),
  ]);
  const lastPage = Math.max(1, Math.ceil(result.total / result.pageSize));

  return (
    <>
      <CampaignHeader campaign={campaign} tab="submissions" />
      <div className="mt-6 flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold">
          신청 <span className="text-primary tabular-nums">{formatCount(result.total)}건</span>
        </h2>
        <p className="text-sm text-muted-foreground">최근 신청 순</p>
      </div>
      {result.items.length === 0 ? (
        <p className="mt-3 text-sm text-muted-foreground">
          {result.total === 0
            ? "아직 신청이 없어요. 공유 링크를 채널에 올려 주세요."
            : "이 쪽에는 신청이 없어요."}
        </p>
      ) : (
        <ul className="mt-3 divide-y border-y">
          {result.items.map((submission) => (
            <SubmissionItem key={submission.id} submission={submission} />
          ))}
        </ul>
      )}
      {(lastPage > 1 || page > lastPage) && (
        <nav aria-label="쪽 이동" className="mt-4 flex items-center justify-center gap-4 text-sm">
          {page > 1 && <PageLink page={Math.min(page - 1, lastPage)}>이전</PageLink>}
          {page} / {lastPage}
          {page < lastPage && <PageLink page={page + 1}>다음</PageLink>}
        </nav>
      )}
    </>
  );
}

function PageLink({ page, children }: { page: number; children: string }) {
  return (
    <Link
      href={`?page=${page}`}
      className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4")}
    >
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
        <span className="shrink-0 rounded-md bg-muted px-2 py-1 text-xs font-bold text-muted-foreground">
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
