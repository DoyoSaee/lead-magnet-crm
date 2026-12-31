import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** 스마트폰의 기본 선택 화면을 쓰는 선택 상자 */
export function NativeSelect({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn(
        "h-11 w-full rounded-lg border border-input bg-background px-3 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:opacity-50 sm:text-sm",
        className,
      )}
      {...props}
    />
  );
}
