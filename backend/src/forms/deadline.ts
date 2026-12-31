/** 한국 시간으로 그날(YYYY-MM-DD)이 시작하는 시각 */
export const startOfDay = (date: string) => new Date(`${date}T00:00:00+09:00`);

/** 한국 시간으로 그날(YYYY-MM-DD)이 끝나는 밤 12시 */
export const endOfDay = (date: string) => new Date(`${date}T24:00:00+09:00`);

/** closedAt은 모집을 끝낸 시각이거나, 앞으로 끝날 시각이다. */
export const isClosed = ({ closedAt }: { closedAt: Date | null }) =>
  closedAt !== null && closedAt <= new Date();
