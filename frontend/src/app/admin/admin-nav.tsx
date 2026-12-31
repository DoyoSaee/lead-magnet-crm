"use client";

import { FileText, Megaphone } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const MENUS = [
  { href: "/admin", label: "캠페인", Icon: Megaphone },
  { href: "/admin/html", label: "신청 페이지", Icon: FileText },
];

/** 스마트폰에서는 화면 아래 탭, 넓은 화면에서는 왼쪽 메뉴로 보인다. */
export function AdminNav() {
  const isHtml = usePathname().startsWith("/admin/html");

  return (
    <nav
      aria-label="주 메뉴"
      className="fixed inset-x-0 bottom-0 z-10 grid grid-cols-2 border-t bg-background pb-[env(safe-area-inset-bottom)] md:static md:grid-cols-1 md:gap-1 md:border-0 md:pb-0"
    >
      {MENUS.map(({ href, label, Icon }) => {
        const active = (href === "/admin/html") === isHtml;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-14 flex-col items-center justify-center gap-0.5 text-xs text-muted-foreground md:h-11 md:flex-row md:justify-start md:gap-3 md:rounded-xl md:px-3 md:text-sm md:hover:bg-muted",
              active && "font-bold text-primary md:bg-secondary md:hover:bg-secondary",
            )}
          >
            <Icon className="size-6 md:size-5" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
