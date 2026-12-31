import { redirect } from "next/navigation";
import { getOperator } from "@/lib/session";
import { AdminNav } from "./admin-nav";
import { LogoutButton } from "./logout-button";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const operator = await getOperator();
  if (!operator) redirect("/login");
  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 pt-3">
          <span className="font-semibold">리드마그넷 CRM</span>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <span className="hidden sm:inline">{operator.email}</span>
            <LogoutButton />
          </div>
        </div>
        <AdminNav />
      </header>
      <main className="mx-auto max-w-3xl px-4 py-6">{children}</main>
    </>
  );
}
