import { Palette } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Logo } from "@/components/logo";
import { getOperator } from "@/lib/session";
import { getTheme } from "@/lib/theme-server";
import { AdminNav } from "./admin-nav";
import { LogoutButton } from "./logout-button";
import { ThemePicker } from "./theme-picker";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const [operator, theme] = await Promise.all([getOperator(), getTheme()]);
  if (!operator) redirect("/login");
  return (
    <div data-theme={theme} className="group/admin md:flex">
      {/* 폰에서는 캠페인 목록에만 상단 메뉴를 두고, 나머지 화면은 한 가지 일에 집중한다. */}
      <header className="max-md:group-has-data-flow/admin:hidden relative z-10 flex h-16 items-center justify-between px-5 md:sticky md:top-0 md:h-dvh md:w-56 md:shrink-0 md:flex-col md:items-stretch md:justify-start md:border-r md:bg-sidebar md:px-4 md:py-7">
        <Link href="/admin" className="text-xl md:mb-7 md:px-3 md:text-[1.375rem]">
          <Logo />
        </Link>
        <AdminNav />
        <div className="flex items-center text-sm text-muted-foreground md:mt-auto md:block">
          <details className="md:hidden">
            <summary
              aria-label="테마 바꾸기"
              className="grid size-11 cursor-pointer list-none place-content-center [&::-webkit-details-marker]:hidden"
            >
              <Palette className="size-5" aria-hidden />
            </summary>
            <div className="absolute inset-x-5 top-15 rounded-2xl border bg-background p-3 shadow-lg">
              <ThemePicker theme={theme} />
            </div>
          </details>
          <div className="mb-4 hidden md:block">
            <p className="mb-1 px-3 text-xs font-bold">테마</p>
            <ThemePicker theme={theme} />
          </div>
          <p className="hidden truncate border-t px-3 pt-4 md:block">{operator.email}</p>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-[66rem] min-w-0 px-5 pt-3 pb-12 md:px-8 md:pt-8 lg:px-15">
        {children}
      </main>
    </div>
  );
}
