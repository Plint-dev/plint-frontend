import { http } from '@/lib/axios';

import type {
  HomeRequestsResponse,
  HomeStatsResponse,
  NoticeDetail,
  NoticeListResponse,
} from '@/features/home/types';

// 홈 칸에 보여 줄 요청 건 · 공지 수
export const HOME_REQUEST_SIZE = 5;
export const HOME_NOTICE_SIZE = 5;

export const homeApi = {
  // TEAM-21 홈 대시보드 통계 (이번 주)
  getStats: (projectId: number) =>
    http.get<HomeStatsResponse>(`/projects/${projectId}/home/stats`),
  // NOTI-03 홈 내 요청 건 (안 읽은 것)
  getRequests: (projectId: number) =>
    http.get<HomeRequestsResponse>(`/projects/${projectId}/home/requests`, {
      params: { size: HOME_REQUEST_SIZE },
    }),
  // NOTICE-02 관리자 공지 목록
  getNotices: () =>
    http.get<NoticeListResponse>('/notices', {
      params: { page: 1, size: HOME_NOTICE_SIZE },
    }),
  // NOTICE-03 관리자 공지 상세 (열면 읽음)
  getNotice: (noticeId: number) =>
    http.get<NoticeDetail>(`/notices/${noticeId}`),
};
