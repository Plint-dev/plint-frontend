import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { notificationApi } from '@/features/notification/api';

import type { NotificationListResponse } from '@/features/notification/types';

// 새 알림을 확인하는 간격
const NOTIFICATION_POLL_MS = 60 * 1000;

export const notificationKeys = {
  all: ['notification'] as const,
  list: () => [...notificationKeys.all, 'list'] as const,
};

// NOTI-01. 로그아웃 직후처럼 토큰이 없을 때는 받지 않음 (팀 찾기 상단은 로그인 가드 밖에서 부름)
export const useNotifications = (enabled = true) =>
  useQuery({
    queryKey: notificationKeys.list(),
    queryFn: notificationApi.getNotifications,
    refetchInterval: NOTIFICATION_POLL_MS,
    enabled,
  });

// NOTI-02. ids를 비우면 전부. 누르는 즉시 읽음으로 보이게 먼저 바꾸고, 실패하면 다시 받음
export const useReadNotifications = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: number[]) => notificationApi.read(ids),
    onMutate: async (ids) => {
      await queryClient.cancelQueries({ queryKey: notificationKeys.list() });
      queryClient.setQueryData<NotificationListResponse>(
        notificationKeys.list(),
        (prev) => {
          if (!prev) return prev;
          const isTarget = (id: number) => ids.length === 0 || ids.includes(id);
          const newlyRead = prev.items.filter(
            (item) => !item.read && isTarget(item.notificationId),
          ).length;
          return {
            ...prev,
            items: prev.items.map((item) =>
              isTarget(item.notificationId) ? { ...item, read: true } : item,
            ),
            unread: ids.length === 0 ? 0 : Math.max(0, prev.unread - newlyRead),
          };
        },
      );
    },
    onSuccess: ({ unread }) => {
      queryClient.setQueryData<NotificationListResponse>(
        notificationKeys.list(),
        (prev) => (prev ? { ...prev, unread } : prev),
      );
    },
    onError: () =>
      queryClient.invalidateQueries({ queryKey: notificationKeys.list() }),
  });
};
