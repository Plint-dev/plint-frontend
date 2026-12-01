import {
  addDays,
  formatShort,
  weekday,
} from '@/components/schedule/scheduleDate';

const isWeekend = (day: string) => weekday(day) === 0 || weekday(day) === 6;

// 시작일 ~ 종료일의 작업일 수 (주말 제외, AI가 태스크를 놓는 기준과 같음). 주말에만 걸쳐 있으면 1
export const countWorkdays = (start: string, end: string) => {
  let count = 0;
  for (let day = start; day <= end; day = addDays(day, 1)) {
    if (!isWeekend(day)) count += 1;
  }
  return Math.max(count, 1);
};

// 12/7 ~ 12/8 (2일), 하루면 12/7 (1일)
export const formatTaskPeriod = (start: string, end: string) => {
  const range =
    start === end
      ? formatShort(start)
      : `${formatShort(start)} ~ ${formatShort(end)}`;
  return `${range} (${countWorkdays(start, end)}일)`;
};
