"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function LogoutButton() {
  const router = useRouter();

  async function handleClick() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/login");
    router.refresh();
  }

  return (
    <Button
      variant="ghost"
      className="h-11 px-3 md:w-full md:border-input md:bg-background"
      onClick={handleClick}
    >
      <LogOut aria-hidden />
      로그아웃
    </Button>
  );
}
