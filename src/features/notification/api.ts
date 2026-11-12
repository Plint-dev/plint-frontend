import { http } from '@/lib/axios';

import type {
  NotificationListResponse,
  NotificationReadResponse,
} from '@/features/notification/types';

// 헤더 알림 목록에 보여 줄 개수 (최신순)
export const NOTIFICATION_PAGE_SIZE = 30;

export const notificationApi = {
  // NOTI-01 내 알림 (최신순)
  getNotifications: () =>
    http.get<NotificationListResponse>('/me/notifications', {
      params: { page: 1, size: NOTIFICATION_PAGE_SIZE },
    }),
  // NOTI-02 읽음 처리. ids를 비우면 전부
  read: (ids: number[]) =>
    http.post<NotificationReadResponse>('/me/notifications/read', { ids }),
};
