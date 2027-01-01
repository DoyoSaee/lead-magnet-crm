export const formatDate = (value: string) =>
  new Date(value).toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    dateStyle: "medium",
    timeStyle: "short",
  });

export const formatDay = (value: string) =>
  new Date(value).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "medium" });

/** 2027-01-31 → 1. 31. */
export const formatMonthDay = (day: string) =>
  `${Number(day.slice(5, 7))}. ${Number(day.slice(8))}.`;

/** 한국 시간으로 며칠인지(YYYY-MM-DD) */
export const dayOf = (value: string) =>
  new Date(value).toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });

export const formatCount = (value: number) => value.toLocaleString("ko-KR");

export const formatRate = (value: number | null) =>
  value === null ? "-" : `${(value * 100).toFixed(1).replace(/\.0$/, "")}%`;

/** 01012345678 → 010-1234-5678. 다른 형식은 그대로 보여준다. */
export const formatPhone = (value: string) => value.replace(/^(01\d)(\d{3,4})(\d{4})$/, "$1-$2-$3");
