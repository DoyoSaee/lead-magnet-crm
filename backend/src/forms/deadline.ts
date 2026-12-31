/** 마감일(YYYY-MM-DD)의 밤 12시. 한국 시간으로 그날까지 신청을 받는다. */
export const endOfDay = (date: string) => new Date(`${date}T24:00:00+09:00`);

/** closedAt은 모집을 끝낸 시각이거나, 앞으로 끝날 시각이다. */
export const isClosed = ({ closedAt }: { closedAt: Date | null }) =>
  closedAt !== null && closedAt <= new Date();
