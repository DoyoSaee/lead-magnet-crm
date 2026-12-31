import Link from "next/link";
import { redirect } from "next/navigation";
import { getOperator } from "@/lib/session";
import { AdminNav } from "./admin-nav";
import { LogoutButton } from "./logout-button";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const operator = await getOperator();
  if (!operator) redirect("/login");
  return (
    <>
      <header className="sticky top-0 z-10 border-b bg-background">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-8 px-4">
          <Link href="/admin" className="text-xl font-black tracking-tight text-primary">
            리드마그넷
          </Link>
          <AdminNav />
          <div className="ml-auto flex items-center gap-3 text-sm text-muted-foreground">
            <span className="hidden md:inline">{operator.email}</span>
            <LogoutButton />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 pt-6 pb-28 sm:pb-12">{children}</main>
    </>
  );
}
