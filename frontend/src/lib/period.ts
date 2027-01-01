/** 모집 기간. 정하지 않은 날짜는 null (YYYY-MM-DD) */
export type Period = { startDate: string | null; deadline: string | null };

export const samePeriod = (a: Period, b: Period) =>
  a.startDate === b.startDate && a.deadline === b.deadline;

/** 바꾼 날짜만 보낸다. 이미 지난 마감일은 그대로 두면 다시 확인받지 않는다. */
export const changedDates = (saved: Period, period: Period): Partial<Period> => ({
  ...(saved.startDate !== period.startDate && { startDate: period.startDate }),
  ...(saved.deadline !== period.deadline && { deadline: period.deadline }),
});

/** 정한 날짜만 "~부터 ~까지"로 잇는다. */
export const periodText = ({ startDate, deadline }: Period, format: (day: string) => string) =>
  [startDate && `${format(startDate)}부터`, deadline && `${format(deadline)}까지`]
    .filter(Boolean)
    .join(" ");

/** 요청문에 쓰는 날짜. 2027-01-05 → 2027년 1월 5일 */
export function longDay(day: string): string {
  const [year, month, date] = day.split("-").map(Number);
  return `${year}년 ${month}월 ${date}일`;
}

/** 앱이 모집 기간을 읽을 수 있게 AI가 head에 넣을 표시 */
export const periodTags = ({ startDate, deadline }: Period) =>
  [
    startDate && `<meta name="start-date" content="${startDate}">`,
    deadline && `<meta name="deadline" content="${deadline}">`,
  ]
    .filter(Boolean)
    .join(" ");
