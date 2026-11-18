import type { NoticeListViewItem } from '@/components/home/dashboard/NoticeView';
import type { AdminNoticeItem } from '@/features/admin/types';

// 홈에서 N 표시: 올린 지 7일 이내 (읽음 여부는 사용자마다 달라서 미리보기에선 안 읽은 것으로)
const NEW_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export const isNoticeNew = (createdAt: string, now: number) =>
  now - Date.parse(createdAt) < NEW_DAYS_MS;

// 미리보기에 함께 보일 홈 공지 (숨긴 공지 · 지금 고치는 공지 제외)
export const toPreviewNotices = (
  notices: AdminNoticeItem[],
  now: number,
  excludeId?: number,
): NoticeListViewItem[] =>
  notices
    .filter((notice) => !notice.hidden && notice.noticeId !== excludeId)
    .map(({ noticeId, kind, title, createdAt }) => ({
      noticeId,
      kind,
      title,
      createdAt,
      isNew: isNoticeNew(createdAt, now),
    }));
