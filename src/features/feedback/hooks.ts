import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { feedbackApi } from '@/features/feedback/api';

import type {
  FeedbackListParams,
  FeedbackSettings,
  FeedbackSettingsRequest,
} from '@/features/feedback/types';

// AI가 분류하는 동안 주제 · 목록을 다시 받는 간격
const CLASSIFYING_POLL_MS = 5000;

export const feedbackKeys = {
  all: ['feedback'] as const,
  lists: (projectId: number) =>
    [...feedbackKeys.all, 'list', projectId] as const,
  list: (projectId: number, params: FeedbackListParams) =>
    [...feedbackKeys.lists(projectId), params] as const,
  topics: (projectId: number) =>
    [...feedbackKeys.all, 'topics', projectId] as const,
  settings: (projectId: number) =>
    [...feedbackKeys.all, 'settings', projectId] as const,
};

// FDB-02. 분류 중이면 끝날 때까지 다시 받음
export const useFeedbackTopics = (projectId: number | undefined) =>
  useQuery({
    queryKey: feedbackKeys.topics(projectId ?? 0),
    queryFn: () => feedbackApi.getTopics(projectId ?? 0),
    enabled: projectId !== undefined,
    refetchInterval: (query) =>
      query.state.data?.classifying ? CLASSIFYING_POLL_MS : false,
  });

// FDB-01. 조건 · 페이지를 바꾸는 동안 이전 목록을 보여 줌
export const useFeedbacks = (
  projectId: number | undefined,
  params: FeedbackListParams,
  options: { isEnabled: boolean; isClassifying: boolean },
) =>
  useQuery({
    queryKey: feedbackKeys.list(projectId ?? 0, params),
    queryFn: () => feedbackApi.getFeedbacks(projectId ?? 0, params),
    enabled: projectId !== undefined && options.isEnabled,
    placeholderData: keepPreviousData,
    refetchInterval: options.isClassifying ? CLASSIFYING_POLL_MS : false,
  });

// FDB-03 (대표 관리자만)
export const useFeedbackSettings = (
  projectId: number | undefined,
  isEnabled: boolean,
) =>
  useQuery({
    queryKey: feedbackKeys.settings(projectId ?? 0),
    queryFn: () => feedbackApi.getSettings(projectId ?? 0),
    enabled: projectId !== undefined && isEnabled,
  });

// FDB-04. 바뀐 값은 응답으로 바로 반영
export const useUpdateFeedbackSettings = (projectId: number | undefined) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: FeedbackSettingsRequest) =>
      feedbackApi.updateSettings(projectId ?? 0, body),
    onSuccess: (updated) =>
      queryClient.setQueryData<FeedbackSettings>(
        feedbackKeys.settings(projectId ?? 0),
        (prev) => (prev ? { ...prev, ...updated } : prev),
      ),
  });
};

// FDB-05 (로그인 없이)
export const useSubmitFeedbackForm = (slug: string) =>
  useMutation({
    mutationFn: (content: string) => feedbackApi.submitForm(slug, content),
  });
