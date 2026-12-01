import { http } from '@/lib/axios';

import type { AdminListSearch } from '@/features/admin/types';

import type {
  AdminServiceFeedbackListResponse,
  MyServiceFeedback,
  ServiceFeedbackForm,
  ServiceFeedbackKind,
  ServiceFeedbackSort,
} from '@/features/serviceFeedback/types';

// 운영 콘솔 피드백 목록 한 쪽 (서버 최대 20)
export const ADMIN_SERVICE_FEEDBACK_PAGE_SIZE = 20;

export const serviceFeedbackApi = {
  create: (body: ServiceFeedbackForm) =>
    http.post<{ serviceFeedbackId: number }>('/service-feedbacks', body),
  getMine: () => http.get<MyServiceFeedback[]>('/service-feedbacks/me'),
  // 운영자만 (page는 1부터, kind가 없으면 모든 종류)
  // 검색: keyword는 작성자 이메일 일부, from · to는 보낸 날짜
  getAll: (
    page: number,
    kind: ServiceFeedbackKind | null,
    sort: ServiceFeedbackSort,
    search: AdminListSearch,
  ) =>
    http.get<AdminServiceFeedbackListResponse>('/admin/service-feedbacks', {
      params: {
        page,
        size: ADMIN_SERVICE_FEEDBACK_PAGE_SIZE,
        kind: kind ?? undefined,
        sort,
        email: search.keyword || undefined,
        from: search.from || undefined,
        to: search.to || undefined,
      },
    }),
};
