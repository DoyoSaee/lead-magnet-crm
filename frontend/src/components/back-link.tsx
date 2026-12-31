import { ChevronLeft } from "lucide-react";
import Link from "next/link";

/** 상세 화면 맨 위의 돌아가기. data-flow가 있으면 폰에서 상단 메뉴를 숨긴다. */
export function BackLink({ href, children }: { href: string; children: string }) {
  return (
    <Link
      data-flow
      href={href}
      className="-ml-1.5 inline-flex h-11 items-center gap-1 pr-3 text-sm text-muted-foreground -mt-3"
    >
      <ChevronLeft className="size-5" aria-hidden />
      {children}
    </Link>
  );
}
