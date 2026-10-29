import { JOB } from '@/types/code';

import type { TaskMark, TaskStatus } from '@/mocks/task';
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

export const TASK_ROLES: Job[] = [
  JOB.PLANNER,
  JOB.DESIGN,
  JOB.FRONTEND,
  JOB.BACKEND,
  JOB.QA,
];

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
