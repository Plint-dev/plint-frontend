import {
  addDays,
  endOfMonth,
  formatShort,
  startOfMonth,
  weekday,
} from '@/components/schedule/scheduleDate';

import type { TaskStatus } from '@/features/task/types';

// 태스크 기간 필터. 기간(시작~마감)이 고른 범위와 하루라도 겹치면 포함
export type TaskPeriodKind =
  | 'ALL'
  | 'THIS_WEEK'
  | 'NEXT_WEEK'
  | 'THIS_MONTH'
  | 'OVERDUE'
  | 'NO_PERIOD'
  | 'CUSTOM';

export type TaskPeriodFilter =
  | { kind: Exclude<TaskPeriodKind, 'CUSTOM'> }
  | { kind: 'CUSTOM'; start: string; end: string };

export const TASK_PERIOD_LABEL: Record<TaskPeriodKind, string> = {
  ALL: '전체',
  THIS_WEEK: '이번 주',
  NEXT_WEEK: '다음 주',
  THIS_MONTH: '이번 달',
  OVERDUE: '기한 지남',
  NO_PERIOD: '기간 없음',
  CUSTOM: '직접 지정',
};

export const DEFAULT_TASK_PERIOD: TaskPeriodFilter = { kind: 'ALL' };

export const taskPeriodLabel = (filter: TaskPeriodFilter) =>
  filter.kind === 'CUSTOM'
    ? `${formatShort(filter.start)} ~ ${formatShort(filter.end)}`
    : TASK_PERIOD_LABEL[filter.kind];

// 주는 월요일부터
const startOfWeek = (day: string) => addDays(day, -((weekday(day) + 6) % 7));

const rangeOf = (filter: TaskPeriodFilter, today: string) => {
  switch (filter.kind) {
    case 'THIS_WEEK':
      return { start: startOfWeek(today), end: addDays(startOfWeek(today), 6) };
    case 'NEXT_WEEK':
      return {
        start: addDays(startOfWeek(today), 7),
        end: addDays(startOfWeek(today), 13),
      };
    case 'THIS_MONTH':
      return { start: startOfMonth(today), end: endOfMonth(today) };
    case 'CUSTOM':
      return { start: filter.start, end: filter.end };
    default:
      return null;
  }
};

interface PeriodTask {
  startDate: string | null;
  endDate: string | null;
  status: TaskStatus;
}

// 시작이나 마감 하나만 있으면 그날 하루짜리로 봄
export const matchesTaskPeriod = (
  task: PeriodTask,
  filter: TaskPeriodFilter,
  today: string,
) => {
  if (filter.kind === 'ALL') return true;
  const start = task.startDate ?? task.endDate;
  const end = task.endDate ?? task.startDate;
  if (filter.kind === 'NO_PERIOD') return start === null;
  if (start === null || end === null) return false;
  // 기한 지남: 마감이 오늘보다 앞이고 아직 끝나지 않은(완료 · 취소가 아닌) 태스크
  if (filter.kind === 'OVERDUE') {
    return end < today && task.status !== 'DONE' && task.status !== 'CANCELED';
  }
  const range = rangeOf(filter, today);
  return range !== null && start <= range.end && end >= range.start;
};
