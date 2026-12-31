import { redirect } from "next/navigation";
import { getOperator } from "@/lib/session";
import { getTheme } from "@/lib/theme-server";
import { LoginForm } from "./login-form";

// 개발할 때만 .env.example의 계정을 미리 채운다. 배포한 화면에는 넣지 않는다.
const DEV_ACCOUNT =
  process.env.NODE_ENV === "development"
    ? { email: "admin@example.com", password: "change-me-1234" }
    : undefined;

/** 과제 검토용 데모 서버에서만 정한다. 정하지 않으면 테스트 로그인 버튼이 없다. */
function demoAccount() {
  const { DEMO_EMAIL: email, DEMO_PASSWORD: password } = process.env;
  return email && password ? { email, password } : undefined;
}

export default async function LoginPage() {
  if (await getOperator()) redirect("/admin");
  return (
    <main data-theme={await getTheme()} className="flex min-h-dvh items-center justify-center p-6">
      <LoginForm defaults={DEV_ACCOUNT} demo={demoAccount()} />
    </main>
  );
}
