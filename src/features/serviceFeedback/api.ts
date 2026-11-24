import { http } from '@/lib/axios';

import type {
  AdminServiceFeedbackListResponse,
  MyServiceFeedback,
  ServiceFeedbackForm,
} from '@/features/serviceFeedback/types';

// 운영 콘솔 피드백 목록 한 쪽 (서버 최대 20)
export const ADMIN_SERVICE_FEEDBACK_PAGE_SIZE = 20;

export const serviceFeedbackApi = {
  create: (body: ServiceFeedbackForm) =>
    http.post<{ serviceFeedbackId: number }>('/service-feedbacks', body),
  getMine: () => http.get<MyServiceFeedback[]>('/service-feedbacks/me'),
  // 운영자만 (page는 1부터)
  getAll: (page: number) =>
    http.get<AdminServiceFeedbackListResponse>('/admin/service-feedbacks', {
      params: { page, size: ADMIN_SERVICE_FEEDBACK_PAGE_SIZE },
    }),
};
