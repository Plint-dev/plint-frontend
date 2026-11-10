import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { requirementApi } from '@/features/requirement/api';

import type {
  RequirementListParams,
  RequirementPriority,
} from '@/features/requirement/types';

export const requirementKeys = {
  all: ['requirement'] as const,
  lists: (projectId: number) =>
    [...requirementKeys.all, 'list', projectId] as const,
  list: (projectId: number, params: RequirementListParams) =>
    [...requirementKeys.lists(projectId), params] as const,
  detail: (requirementId: number) =>
    [...requirementKeys.all, 'detail', requirementId] as const,
};

// REQ-01. 조건 · 페이지를 바꾸는 동안 이전 목록을 보여 줌
export const useRequirements = (
  projectId: number | undefined,
  params: RequirementListParams,
) =>
  useQuery({
    queryKey: requirementKeys.list(projectId ?? 0, params),
    queryFn: () => requirementApi.getRequirements(projectId ?? 0, params),
    enabled: projectId !== undefined,
    placeholderData: keepPreviousData,
  });

// REQ-02
export const useRequirement = (requirementId: number | undefined) =>
  useQuery({
    queryKey: requirementKeys.detail(requirementId ?? 0),
    queryFn: () => requirementApi.getRequirement(requirementId ?? 0),
    enabled: requirementId !== undefined,
  });

// REQ-03. 바꾸면 목록(우선순위 필터 · 회색 표시)과 상세를 다시 불러옴
export const useUpdatePriority = (projectId: number | undefined) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      requirementId,
      priority,
    }: {
      requirementId: number;
      priority: RequirementPriority;
    }) => requirementApi.updatePriority(requirementId, priority),
    onSuccess: ({ requirementId }) => {
      if (projectId !== undefined) {
        void queryClient.invalidateQueries({
          queryKey: requirementKeys.lists(projectId),
        });
      }
      void queryClient.invalidateQueries({
        queryKey: requirementKeys.detail(requirementId),
      });
    },
  });
};
