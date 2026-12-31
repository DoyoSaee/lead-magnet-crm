import { redirect } from "next/navigation";
import { getOperator } from "@/lib/session";
import { LogoutButton } from "./logout-button";

export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const operator = await getOperator();
  if (!operator) redirect("/login");
  return (
    <>
      <header className="flex items-center justify-between border-b px-6 py-3">
        <span className="font-semibold">리드마그넷 CRM</span>
        <div className="flex items-center gap-3 text-sm text-muted-foreground">
          {operator.email}
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto max-w-5xl p-6">{children}</main>
    </>
  );
}
