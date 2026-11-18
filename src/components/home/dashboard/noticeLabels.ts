import { formatMonthDay, toSeoulDate } from '@/lib/date';

import type { NoticeKind } from '@/features/home/types';

// 홈 '관리자 공지' · 운영 콘솔 공지에서 같이 씀

export const NOTICE_KIND: Record<
  NoticeKind,
  { label: string; className: string }
> = {
  MAINTENANCE: { label: '점검', className: 'bg-danger-soft text-danger' },
  UPDATE: { label: '업데이트', className: 'bg-primary-soft text-primary' },
  NOTICE: { label: '안내', className: 'bg-success-soft text-success' },
};

export const NOTICE_AUTHOR = 'Plint 운영팀';

// 2026-11-16T.. → 11/16 (서울 기준)
export const noticeShortDate = (dateTime: string) =>
  formatMonthDay(toSeoulDate(dateTime));
