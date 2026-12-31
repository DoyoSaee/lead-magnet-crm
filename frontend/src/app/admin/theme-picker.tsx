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
    <div role="group" aria-label="테마">
      <p className="flex justify-between px-1.5 font-bold text-foreground">
        테마 <span>{THEMES.find(({ key }) => key === theme)?.label}</span>
      </p>
      <div className="mt-1 grid grid-cols-5">
        {THEMES.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            aria-label={label}
            aria-pressed={key === theme}
            title={label}
            onClick={(event) => handleClick(event, key)}
            className="group/swatch grid h-11 cursor-pointer place-content-center rounded-lg"
          >
            <span
              data-theme={key}
              className="grid size-7.5 place-content-center rounded-full bg-primary text-primary-foreground ring-offset-2 group-hover/swatch:ring-2 group-hover/swatch:ring-border group-aria-pressed/swatch:ring-2 group-aria-pressed/swatch:ring-primary"
            >
              <Check
                className="invisible size-5 stroke-3 group-aria-pressed/swatch:visible"
                aria-hidden
              />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
