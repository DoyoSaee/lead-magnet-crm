import { redirect } from "next/navigation";
import { getOperator } from "@/lib/session";
import { LoginForm } from "./login-form";

// 개발할 때만 .env.example의 계정을 미리 채운다. 배포한 화면에는 넣지 않는다.
const DEV_ACCOUNT =
  process.env.NODE_ENV === "development"
    ? { email: "admin@example.com", password: "change-me-1234" }
    : undefined;

export default async function LoginPage() {
  if (await getOperator()) redirect("/admin");
  return (
    <main className="flex min-h-dvh items-center justify-center bg-muted p-4">
      <LoginForm defaults={DEV_ACCOUNT} />
    </main>
  );
}
