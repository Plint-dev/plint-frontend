export const DAY_MS = 24 * 60 * 60 * 1000;

// 서버 날짜(LocalDate, YYYY-MM-DD)는 서울 기준
const todayInSeoul = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(
    new Date(),
  );

// 오늘부터 그 날까지 남은 날. 0이면 오늘, 음수면 지남
export const daysUntil = (date: string) =>
  Math.round((Date.parse(date) - Date.parse(todayInSeoul())) / DAY_MS);

// 2026-11-07 → 11/7
export const formatMonthDay = (date: string) => {
  const [, month, day] = date.split('-').map(Number);
  return `${month}/${day}`;
};

// 오늘(서울)부터 days일 뒤 날짜 (YYYY-MM-DD)
export const addDaysFromToday = (days: number) =>
  new Date(Date.parse(todayInSeoul()) + days * DAY_MS)
    .toISOString()
    .slice(0, 10);
