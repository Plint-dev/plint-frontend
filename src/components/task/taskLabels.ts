import { formatMonthDay } from '@/lib/date';
import { JOB } from '@/types/code';

import type { TaskMark, TaskStatus } from '@/features/task/types';
import type { Job } from '@/types/code';

type DotColor = 'gray' | 'blue' | 'green' | 'yellow' | 'orange' | 'red';

export const TASK_STATUSES: TaskStatus[] = [
  'TODO',
  'IN_PROGRESS',
  'DONE',
  'CANCELED',
];

export const TASK_STATUS: Record<
  TaskStatus,
  { label: string; color: DotColor }
> = {
  TODO: { label: '할 일', color: 'gray' },
  IN_PROGRESS: { label: '진행 중', color: 'blue' },
  DONE: { label: '완료', color: 'green' },
  CANCELED: { label: '취소', color: 'gray' },
};

export const TASK_MARK: Record<TaskMark, { label: string; color: DotColor }> = {
  CHANGED: { label: '바뀜', color: 'blue' },
  NEW: { label: '새로 추가', color: 'green' },
};

export const TASK_ROLES: Job[] = [JOB.FRONTEND, JOB.BACKEND];

export interface TaskFilterValues {
  roles: Job[];
  statuses: TaskStatus[];
  isBlockedOnly: boolean;
}

export const DEFAULT_TASK_FILTERS: TaskFilterValues = {
  roles: TASK_ROLES,
  statuses: TASK_STATUSES,
  isBlockedOnly: false,
};

// 12/7 ~ 12/8 (하루면 12/7)
export const formatTaskPeriod = (start: string, end: string) =>
  start === end
    ? formatMonthDay(start)
    : `${formatMonthDay(start)} ~ ${formatMonthDay(end)}`;
