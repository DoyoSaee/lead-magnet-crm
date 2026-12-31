import Link from "next/link";
import { cn } from "@/lib/utils";
import { buttonVariants } from "./ui/button";

/** 이전·다음 쪽. 한 쪽뿐이면 보이지 않는다. */
export function PageNav({
  page,
  lastPage,
  hrefOf,
}: {
  page: number;
  lastPage: number;
  hrefOf: (page: number) => string;
}) {
  if (lastPage === 1 && page === 1) return null;
  const link = (target: number, label: string) => (
    <Link href={hrefOf(target)} className={cn(buttonVariants({ variant: "outline" }), "h-11 px-4")}>
      {label}
    </Link>
  );
  return (
    <nav aria-label="쪽 이동" className="mt-4 flex items-center justify-center gap-4 text-sm">
      {page > 1 && link(Math.min(page - 1, lastPage), "이전")}
      {page} / {lastPage}
      {page < lastPage && link(page + 1, "다음")}
    </nav>
  );
}
