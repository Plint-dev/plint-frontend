import { http } from '@/lib/axios';

import type {
  AdminNoticeCreateResponse,
  AdminNoticeDetail,
  AdminNoticeForm,
  AdminNoticeHiddenResponse,
  AdminNoticeListResponse,
} from '@/features/admin/types';

// 운영 콘솔 공지 목록 한 쪽 (서버 최대 10)
export const ADMIN_NOTICE_PAGE_SIZE = 10;

export const adminApi = {
  // NOTICE-07 운영자용 공지 목록 (page는 1부터)
  getNotices: (page: number) =>
    http.get<AdminNoticeListResponse>('/admin/notices', {
      params: { page, size: ADMIN_NOTICE_PAGE_SIZE },
    }),
  // NOTICE-08 운영자용 공지 상세 (수정 화면)
  getNotice: (noticeId: number) =>
    http.get<AdminNoticeDetail>(`/admin/notices/${noticeId}`),
  // NOTICE-01 올리기
  createNotice: (body: AdminNoticeForm) =>
    http.post<AdminNoticeCreateResponse>('/notices', body),
  // NOTICE-04 수정
  updateNotice: (noticeId: number, body: AdminNoticeForm) =>
    http.put<AdminNoticeDetail>(`/notices/${noticeId}`, body),
  // NOTICE-06 숨김 · 숨김 해제
  updateNoticeHidden: (noticeId: number, hidden: boolean) =>
    http.patch<AdminNoticeHiddenResponse>(`/notices/${noticeId}/hidden`, {
      hidden,
    }),
  // NOTICE-05 삭제
  deleteNotice: (noticeId: number) => http.delete<null>(`/notices/${noticeId}`),
};
