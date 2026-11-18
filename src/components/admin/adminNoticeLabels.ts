import { toSeoulDate } from '@/lib/date';

import type { NoticeKind } from '@/features/home/types';

// 올리기 · 수정 폼의 종류 순서 (기본 안내)
export const NOTICE_KIND_ORDER: NoticeKind[] = [
  'NOTICE',
  'UPDATE',
  'MAINTENANCE',
];

export const NOTICE_TITLE_MAX = 100;
export const NOTICE_CONTENT_MAX = 5000;

// 2026-11-16T.. → 2026.11.16 (서울 기준)
export const formatDotDate = (dateTime: string) =>
  toSeoulDate(dateTime).split('-').join('.');
