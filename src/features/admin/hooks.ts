import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { adminApi } from '@/features/admin/api';
import { homeKeys } from '@/features/home/hooks';

import type {
  AdminNoticeFilter,
  AdminNoticeForm,
} from '@/features/admin/types';

export const adminKeys = {
  all: ['admin'] as const,
  notices: () => [...adminKeys.all, 'notices'] as const,
  noticeList: (page: number, filter: AdminNoticeFilter) =>
    [...adminKeys.notices(), 'list', page, filter] as const,
  notice: (noticeId: number) =>
    [...adminKeys.notices(), 'detail', noticeId] as const,
};

// 운영 콘솔 공지 에러 문구 (토스트)
export const ADMIN_NOTICE_ERRORS = {
  NOTICE_403_NOT_OPERATOR: 'Plint 운영자만 공지를 관리할 수 있어요',
  NOTICE_404_NOT_FOUND: '이미 삭제된 공지예요',
};

// NOTICE-07. 쪽을 넘겨도 받는 동안 앞 쪽을 그대로 보여 줌
export const useAdminNotices = (page: number, filter: AdminNoticeFilter) =>
  useQuery({
    queryKey: adminKeys.noticeList(page, filter),
    queryFn: () => adminApi.getNotices(page, filter),
    placeholderData: keepPreviousData,
  });

// NOTICE-08
export const useAdminNotice = (noticeId: number) =>
  useQuery({
    queryKey: adminKeys.notice(noticeId),
    queryFn: () => adminApi.getNotice(noticeId),
    enabled: Number.isInteger(noticeId) && noticeId > 0,
    retry: false,
  });

// 바꾼 뒤 운영 콘솔 목록 · 상세와 사용자 홈 공지(NOTICE-02 · 03)를 다시 받음
const useInvalidateNotices = () => {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: adminKeys.notices() }),
      queryClient.invalidateQueries({ queryKey: homeKeys.notices() }),
    ]);
};

// NOTICE-01
export const useCreateNotice = () => {
  const invalidate = useInvalidateNotices();
  return useMutation({
    mutationFn: adminApi.createNotice,
    onSuccess: invalidate,
  });
};

// NOTICE-04
export const useUpdateNotice = () => {
  const invalidate = useInvalidateNotices();
  return useMutation({
    mutationFn: ({
      noticeId,
      body,
    }: {
      noticeId: number;
      body: AdminNoticeForm;
    }) => adminApi.updateNotice(noticeId, body),
    onSettled: invalidate,
  });
};

// NOTICE-06
export const useUpdateNoticeHidden = () => {
  const invalidate = useInvalidateNotices();
  return useMutation({
    mutationFn: ({ noticeId, hidden }: { noticeId: number; hidden: boolean }) =>
      adminApi.updateNoticeHidden(noticeId, hidden),
    onSettled: invalidate,
  });
};

// NOTICE-05
export const useDeleteNotice = () => {
  const invalidate = useInvalidateNotices();
  return useMutation({
    mutationFn: adminApi.deleteNotice,
    onSettled: invalidate,
  });
};
