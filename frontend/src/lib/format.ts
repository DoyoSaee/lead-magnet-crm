export const formatDate = (value: string) =>
  new Date(value).toLocaleString("ko-KR", {
    timeZone: "Asia/Seoul",
    dateStyle: "medium",
    timeStyle: "short",
  });

export const formatDay = (value: string) =>
  new Date(value).toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", dateStyle: "medium" });

/** 모집이 끝나는 시각 → 신청을 받는 마지막 날(YYYY-MM-DD). 밤 12시에 끝나면 그 전날이다. */
export const lastDayOf = (closedAt: string) =>
  new Date(Date.parse(closedAt) - 1).toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });

export const formatCount = (value: number) => value.toLocaleString("ko-KR");

export const formatRate = (value: number | null) =>
  value === null ? "-" : `${(value * 100).toFixed(1).replace(/\.0$/, "")}%`;

/** 01012345678 → 010-1234-5678. 다른 형식은 그대로 보여준다. */
export const formatPhone = (value: string) => value.replace(/^(01\d)(\d{3,4})(\d{4})$/, "$1-$2-$3");
