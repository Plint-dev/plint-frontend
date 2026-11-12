import { http } from '@/lib/axios';

import type {
  FeedbackListParams,
  FeedbackListResponse,
  FeedbackSettings,
  FeedbackSettingsRequest,
  FeedbackSettingsUpdateResponse,
  FeedbackTopicsResponse,
} from '@/features/feedback/types';

export const feedbackApi = {
  // FDB-01 피드백 목록 조회 (분류 · 출처는 여러 개를 같은 이름으로 반복)
  getFeedbacks: (projectId: number, params: FeedbackListParams) =>
    http.get<FeedbackListResponse>(`/projects/${projectId}/feedbacks`, {
      params,
      paramsSerializer: { indexes: null },
    }),
  // FDB-02 피드백 주제 조회
  getTopics: (projectId: number) =>
    http.get<FeedbackTopicsResponse>(`/projects/${projectId}/feedback/topics`),
  // FDB-03 피드백 설정 조회 (처음 보면 공개 폼 링크를 만듦)
  getSettings: (projectId: number) =>
    http.get<FeedbackSettings>(`/projects/${projectId}/feedback/settings`),
  // FDB-04 피드백 설정 변경
  updateSettings: (projectId: number, body: FeedbackSettingsRequest) =>
    http.patch<FeedbackSettingsUpdateResponse>(
      `/projects/${projectId}/feedback/settings`,
      body,
    ),
  // FDB-05 공개 폼으로 피드백 보내기 (로그인 없이)
  submitForm: (slug: string, content: string) =>
    http.post(`/public/forms/${slug}/feedbacks`, { content }),
};
