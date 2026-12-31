"use client";

import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import type { MouseEvent } from "react";
import { type Theme, THEME_COOKIE, THEMES } from "@/lib/theme";

/** 고른 테마를 이 브라우저에 1년 동안 저장한다. */
function saveTheme(theme: Theme) {
  document.cookie = `${THEME_COOKIE}=${theme}; path=/; max-age=31536000; samesite=lax`;
}

export function ThemePicker({ theme }: { theme: Theme }) {
  const router = useRouter();

  function handleClick(event: MouseEvent, key: Theme) {
    saveTheme(key);
    // 서버 응답을 기다리지 않고 색부터 바꾼다.
    event.currentTarget.closest("[data-theme]")?.setAttribute("data-theme", key);
    router.refresh();
  }

  return (
    <div role="group" aria-label="테마" className="grid grid-cols-5">
      {THEMES.map(({ key, label }) => (
        <button
          key={key}
          type="button"
          aria-pressed={key === theme}
          onClick={(event) => handleClick(event, key)}
          className="group/swatch grid min-h-14 cursor-pointer place-content-center justify-items-center gap-1 rounded-lg text-xs whitespace-nowrap text-muted-foreground hover:bg-muted aria-pressed:font-bold aria-pressed:text-foreground"
        >
          <span
            data-theme={key}
            className="grid size-6 place-content-center rounded-full bg-primary text-primary-foreground"
          >
            <Check className="invisible size-4 group-aria-pressed/swatch:visible" aria-hidden />
          </span>
          {label}
        </button>
      ))}
    </div>
  );
}
