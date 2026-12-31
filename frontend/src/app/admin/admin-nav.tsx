"use client";

import { Archive, Megaphone } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const MENUS = [
  { href: "/admin", label: "캠페인", Icon: Megaphone },
  { href: "/admin/html", label: "페이지 보관함", Icon: Archive },
];

/** 넓은 화면의 왼쪽 메뉴. 폰에서는 캠페인 목록 아래의 링크로 보관함에 간다. */
export function AdminNav() {
  const isHtml = usePathname().startsWith("/admin/html");

  return (
    <nav aria-label="주 메뉴" className="hidden gap-1 md:grid">
      {MENUS.map(({ href, label, Icon }) => {
        const active = (href === "/admin/html") === isHtml;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex h-12 items-center gap-3 rounded-xl px-3 text-sm font-bold hover:bg-border",
              active && "bg-secondary text-secondary-foreground hover:bg-secondary",
            )}
          >
            <Icon className="size-5" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
