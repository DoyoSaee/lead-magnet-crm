"use client";

import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const ERRORS: Record<number, string> = {
  400: "이메일과 비밀번호를 확인해 주세요.",
  401: "이메일 또는 비밀번호가 맞지 않아요.",
  429: "로그인을 너무 많이 시도했어요. 1분 뒤에 다시 시도해 주세요.",
};

type Account = { email: string; password: string };

export function LoginForm({ defaults, demo }: { defaults?: Account; demo?: Account }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void login({ email: String(form.get("email")), password: String(form.get("password")) });
  }

  async function login(account: Account) {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(account),
      });
      if (response.ok) {
        router.replace("/admin");
        router.refresh();
        return;
      }
      setError(ERRORS[response.status] ?? "로그인하지 못했어요. 다시 시도해 주세요.");
    } catch {
      setError("서버에 연결하지 못했어요. 잠시 뒤 다시 시도해 주세요.");
    }
    setPending(false);
  }

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-3xl">
        <Logo />
      </h1>
      <p className="mt-2 mb-8 text-muted-foreground">신청 페이지부터 채널별 성과까지 한곳에서</p>
      <form onSubmit={handleSubmit} className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="email">이메일</Label>
          <Input
            id="email"
            className="h-12"
            name="email"
            type="email"
            autoComplete="username"
            defaultValue={defaults?.email}
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="password">비밀번호</Label>
          <Input
            id="password"
            className="h-12"
            name="password"
            type="password"
            autoComplete="current-password"
            defaultValue={defaults?.password}
            required
          />
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" disabled={pending} className="h-12 text-base">
          {pending ? "로그인하는 중…" : "로그인"}
        </Button>
      </form>
      {demo && (
        <div className="mt-8 grid gap-3 border-t pt-8">
          <Button
            type="button"
            variant="outline"
            disabled={pending}
            onClick={() => login(demo)}
            className="h-12 text-base"
          >
            테스트 계정으로 둘러보기
          </Button>
          <p className="text-center break-keep">
            편하게 검토하실 수 있도록 데모에만 넣은 버튼입니다. 실제 운영에서는 보이지 않습니다.
            명단이 모두에게 보이니 신청할 때는 가상 정보를 적어 주세요.
          </p>
        </div>
      )}
    </div>
  );
}
