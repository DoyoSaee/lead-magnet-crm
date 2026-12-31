"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const MENUS = [
  { href: "/admin", label: "캠페인" },
  { href: "/admin/html", label: "HTML" },
];

export function AdminNav() {
  const pathname = usePathname();
  const isHtml = pathname.startsWith("/admin/html");

  return (
    <nav className="mx-auto flex max-w-3xl px-2">
      {MENUS.map(({ href, label }) => {
        const active = (href === "/admin/html") === isHtml;
        return (
          <Link
            key={href}
            href={href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "border-b-2 border-transparent px-3 py-3 text-sm text-muted-foreground",
              active && "border-foreground font-semibold text-foreground",
            )}
          >
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
