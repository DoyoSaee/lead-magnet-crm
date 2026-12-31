import Link from "next/link";
import { redirect } from "next/navigation";
import { getOperator } from "@/lib/session";
import { AdminNav } from "./admin-nav";
import { LogoutButton } from "./logout-button";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const operator = await getOperator();
  if (!operator) redirect("/login");
  return (
    <div className="group/admin md:flex">
      {/* 만들기 화면에서는 폰의 상단과 하단 메뉴를 숨기고 한 단계에 집중한다. */}
      <header className="max-md:group-has-data-flow/admin:hidden sticky top-0 z-10 flex h-14 items-center justify-between border-b bg-background px-4 md:h-dvh md:w-52 md:shrink-0 md:flex-col md:items-stretch md:justify-start md:border-r md:border-b-0 md:py-6">
        <Link
          href="/admin"
          className="text-xl font-black tracking-tight text-primary md:mb-6 md:px-3 md:text-2xl"
        >
          리드마그넷
        </Link>
        <AdminNav />
        <div className="text-sm text-muted-foreground md:mt-auto">
          <p className="hidden truncate px-3 md:block">{operator.email}</p>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl min-w-0 px-4 pt-6 pb-28 md:px-8 md:pt-8 md:pb-12">
        {children}
      </main>
    </div>
  );
}
