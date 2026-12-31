export const THEMES = [
  { key: "strawberry", label: "딸기" },
  { key: "sky", label: "하늘" },
  { key: "navy", label: "남색" },
  { key: "black", label: "검정" },
  { key: "chocolate", label: "초콜릿" },
] as const;

export type Theme = (typeof THEMES)[number]["key"];

export const THEME_COOKIE = "theme";
