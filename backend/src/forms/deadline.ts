import { applyDecorators } from '@nestjs/common';
import { isISO8601, IsISO8601, Matches } from 'class-validator';

/** ISO 8601에는 2027-W02-3 같은 표기도 있어서 모양을 따로 정한다. */
const DAY = /^[12]\d{3}-\d{2}-\d{2}$/;

/** YYYY-MM-DD로 적은, 달력에 있는 날짜인지 */
export const isDay = (value: string) =>
  DAY.test(value) && isISO8601(value, { strict: true });

/** 요청 값이 YYYY-MM-DD로 적은, 달력에 있는 날짜인지 확인한다. */
export const IsDay = (message = '날짜를 확인해 주세요.') =>
  applyDecorators(
    Matches(DAY, { message }),
    IsISO8601({ strict: true }, { message }),
  );

/** DB의 날짜를 YYYY-MM-DD로 바꾼다. */
export const toDay = (date: Date | null) =>
  date?.toISOString().slice(0, 10) ?? null;

/** 한국 시간으로 그날(YYYY-MM-DD)이 시작하는 시각 */
export const startOfDay = (date: string) => new Date(`${date}T00:00:00+09:00`);

/** 한국 시간으로 그날(YYYY-MM-DD)이 끝나는 밤 12시 */
export const endOfDay = (date: string) => new Date(`${date}T24:00:00+09:00`);

/** 마감일의 밤 12시가 지났는지. 마감일이 없으면 지나지 않는다. */
export const isPast = (deadline: Date | null) =>
  deadline !== null && endOfDay(toDay(deadline)!) <= new Date();

/** 시작일이 아직 오지 않았는지. 시작일이 없으면 공개하자마자 받는다. */
export const isUpcoming = ({ startDate }: { startDate: Date | null }) =>
  startDate !== null && startOfDay(toDay(startDate)!) > new Date();

/** 직접 끝냈거나 마감일이 지나면 모집이 끝난 것이다. */
export const isClosed = (form: {
  closedAt: Date | null;
  deadline: Date | null;
}) => form.closedAt !== null || isPast(form.deadline);
