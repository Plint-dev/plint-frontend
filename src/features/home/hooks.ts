import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { homeApi } from '@/features/home/api';
import { notificationApi } from '@/features/notification/api';
import { notificationKeys } from '@/features/notification/hooks';

export const homeKeys = {
  all: ['home'] as const,
  stats: (projectId: number) => [...homeKeys.all, 'stats', projectId] as const,
  requests: () => [...homeKeys.all, 'requests'] as const,
  requestList: (projectId: number) =>
    [...homeKeys.requests(), projectId] as const,
  notices: () => [...homeKeys.all, 'notices'] as const,
  notice: (noticeId: number) =>
    [...homeKeys.notices(), 'detail', noticeId] as const,
};

// TEAM-21
export const useHomeStats = (projectId: number) =>
  useQuery({
    queryKey: homeKeys.stats(projectId),
    queryFn: () => homeApi.getStats(projectId),
  });

// NOTI-03. 헤더 알림을 읽으면 여기도 줄도록 창으로 돌아올 때 다시 받음
export const useHomeRequests = (projectId: number) =>
  useQuery({
    queryKey: homeKeys.requestList(projectId),
    queryFn: () => homeApi.getRequests(projectId),
    refetchOnWindowFocus: true,
  });

// 요청 건을 열면 알림 읽음(NOTI-02) 뒤 요청 건 · 헤더 알림을 다시 받음
export const useReadHomeRequest = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (notificationId: number) =>
      notificationApi.read([notificationId]),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: homeKeys.requests() });
      void queryClient.invalidateQueries({ queryKey: notificationKeys.all });
    },
  });
};

// NOTICE-02
export const useNotices = () =>
  useQuery({ queryKey: homeKeys.notices(), queryFn: homeApi.getNotices });

// NOTICE-03. 열면 서버가 읽음 처리해서, 받은 뒤 목록(N 표시)을 다시 받음
export const useNotice = (noticeId: number | null) => {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: homeKeys.notice(noticeId ?? 0),
    queryFn: async () => {
      const notice = await homeApi.getNotice(noticeId ?? 0);
      void queryClient.invalidateQueries({
        queryKey: homeKeys.notices(),
        exact: true,
      });
      return notice;
    },
    enabled: noticeId !== null,
  });
};
