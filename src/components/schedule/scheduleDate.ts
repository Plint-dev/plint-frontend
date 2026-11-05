// 일정 날짜 계산. 시간대 차이가 끼지 않게 'YYYY-MM-DD' 문자열과 UTC 자정 Date만 씀 (표시는 Asia/Seoul 기준 날짜 그대로)

const DAY_MS = 24 * 60 * 60 * 1000;

export const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

export const toDate = (value: string) => {
  const [year, month, day] = value.split('-').map(Number);
  return new Date(Date.UTC(year, month - 1, day));
};

export const toKey = (date: Date) => date.toISOString().slice(0, 10);

export const addDays = (value: string, days: number) =>
  toKey(new Date(toDate(value).getTime() + days * DAY_MS));

export const diffDays = (from: string, to: string) =>
  Math.round((toDate(to).getTime() - toDate(from).getTime()) / DAY_MS);

export const weekday = (value: string) => toDate(value).getUTCDay();

export const startOfMonth = (value: string) => `${value.slice(0, 7)}-01`;

export const endOfMonth = (value: string) => {
  const date = toDate(startOfMonth(value));
  date.setUTCMonth(date.getUTCMonth() + 1);
  return addDays(toKey(date), -1);
};

export const addMonths = (value: string, months: number) => {
  const date = toDate(startOfMonth(value));
  date.setUTCMonth(date.getUTCMonth() + months);
  return toKey(date);
};

// 시작 날짜가 있는 주의 일요일부터 끝 날짜가 있는 주의 토요일까지, 7일씩 묶음
export const weeksBetween = (start: string, end: string) => {
  const first = addDays(start, -weekday(start));
  const last = addDays(end, 6 - weekday(end));
  const weeks: string[][] = [];
  for (let day = first; day <= last; day = addDays(day, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, index) => addDays(day, index)));
  }
  return weeks;
};

export const formatMonth = (value: string) =>
  `${value.slice(0, 4)}년 ${Number(value.slice(5, 7))}월`;

// 2026. 10. 11
export const formatDot = (value: string) =>
  `${value.slice(0, 4)}. ${value.slice(5, 7)}. ${value.slice(8, 10)}`;

// 10/11
export const formatShort = (value: string) =>
  `${Number(value.slice(5, 7))}/${Number(value.slice(8, 10))}`;

// 10/22 (수)
export const formatWithWeekday = (value: string) =>
  `${formatShort(value)} (${WEEKDAYS[weekday(value)]})`;

// 2026.10.11 · 2026. 10. 11 · 2026-10-11 을 받아 'YYYY-MM-DD'로. 형식이 틀리면 null
export const parseDateInput = (input: string) => {
  const match = input
    .trim()
    .match(/^(\d{4})\s*[.-]\s*(\d{1,2})\s*[.-]\s*(\d{1,2})$/);
  if (!match) return null;
  const [, year, month, day] = match;
  const value = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  return toKey(toDate(value)) === value ? value : null;
};
