import "server-only";
import { cookies } from "next/headers";
import { type Theme, THEME_COOKIE, THEMES } from "./theme";

/** 이 브라우저에서 고른 테마. 서버에서 읽어서 첫 화면부터 고른 색으로 보인다. */
export async function getTheme(): Promise<Theme> {
  const saved = (await cookies()).get(THEME_COOKIE)?.value;
  return THEMES.find(({ key }) => key === saved)?.key ?? "strawberry";
}
