import Link from "next/link";
import { redirect } from "next/navigation";
import { BackLink } from "@/components/back-link";
import { PageNav } from "@/components/page-nav";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { getFromBackend } from "@/lib/backend";
import { formatCount } from "@/lib/format";
import type { HtmlFilePage } from "@/lib/html-file";
import { cn } from "@/lib/utils";
import { ArchiveList } from "./archive-list";

/** 주소에 날짜가 아닌 값이 있으면 고르지 않은 것으로 본다. */
const dateOf = (value: unknown) =>
  typeof value === "string" &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  new Date(value).toJSON()?.startsWith(value)
    ? value
    : "";

export default async function HtmlListPage({ searchParams }: PageProps<"/admin/html">) {
  const query = await searchParams;
  const requested = Number(query.page);
  const page = Number.isInteger(requested) && requested > 0 ? requested : 1;
  const [from, to] = [dateOf(query.from), dateOf(query.to)];
  const filtered = Boolean(from || to);
  const hrefOf = (target: number) =>
    `?${new URLSearchParams({ page: String(target), ...(from && { from }), ...(to && { to }) })}`;

  const result = await getFromBackend<HtmlFilePage>(`/html-files${hrefOf(page)}`);
  const lastPage = Math.max(1, Math.ceil(result.total / result.pageSize));
  // 마지막 쪽을 모두 지웠으면 남은 마지막 쪽으로 보낸다.
  if (page > lastPage) redirect(`/admin/html${hrefOf(lastPage)}`);

  return (
    <>
      <div className="md:hidden">
        <BackLink href="/admin">캠페인 목록</BackLink>
      </div>
      <h1 className="text-[1.625rem] leading-tight font-extrabold tracking-tight md:text-[1.75rem]">
        페이지 보관함
      </h1>

      {(result.total > 0 || filtered) && (
        <form
          // 필터를 지우면 입력칸도 비운다.
          key={`${from}~${to}`}
          className="mt-5 flex flex-wrap items-center gap-2"
        >
          <div className="flex items-center gap-2 max-md:w-full">
            <Input
              aria-label="만든 날짜 시작"
              name="from"
              type="date"
              defaultValue={from}
              className="h-11 min-w-0 md:w-40"
            />
            ~
            <Input
              aria-label="만든 날짜 끝"
              name="to"
              type="date"
              defaultValue={to}
              className="h-11 min-w-0 md:w-40"
            />
          </div>
          <Button type="submit" variant="outline" className="h-11 px-5">
            찾기
          </Button>
          {filtered && (
            <Link
              href="/admin/html"
              className={cn(buttonVariants({ variant: "ghost" }), "h-11 px-4")}
            >
              전체 보기
            </Link>
          )}
          <p className="ml-auto font-bold">{formatCount(result.total)}개</p>
        </form>
      )}

      {result.items.length === 0 ? (
        <p className="mt-6 text-muted-foreground">
          {filtered
            ? "이 기간에 만든 페이지가 없어요."
            : "아직 올린 신청 페이지가 없어요. 캠페인을 만들 때 올린 페이지가 여기에 모여요."}
        </p>
      ) : (
        <ArchiveList key={hrefOf(page)} files={result.items} />
      )}
      <PageNav page={page} lastPage={lastPage} hrefOf={hrefOf} />
    </>
  );
}
