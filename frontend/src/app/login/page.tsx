import { redirect } from "next/navigation";
import { getOperator } from "@/lib/session";
import { LoginForm } from "./login-form";

export default async function LoginPage() {
  if (await getOperator()) redirect("/admin");
  return (
    <main className="flex min-h-dvh items-center justify-center bg-muted p-4">
      <LoginForm />
    </main>
  );
}
