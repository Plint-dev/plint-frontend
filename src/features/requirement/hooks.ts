import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { documentKeys } from '@/features/document/hooks';
import { requirementApi } from '@/features/requirement/api';

import type {
  RequirementAddRequest,
  RequirementDetail,
  RequirementListParams,
  RequirementListResponse,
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
  search: (projectId: number, q: string) =>
    [...requirementKeys.all, 'search', projectId, q] as const,
  precheck: (projectId: number, text: string) =>
    [...requirementKeys.all, 'precheck', projectId, text] as const,
};

// REQ-05. 입력을 멈춘 뒤의 문장만 검사 (text가 비면 부르지 않음)
export const useRequirementPrecheck = (
  projectId: number | undefined,
  text: string,
) =>
  useQuery({
    queryKey: requirementKeys.precheck(projectId ?? 0, text),
    queryFn: () => requirementApi.precheck(projectId ?? 0, text),
    enabled: projectId !== undefined && text !== '',
    staleTime: Infinity,
    retry: false,
  });

// 요구사항 추가 · 되돌리기 뒤 새 버전 · 원문 검토 · 요구사항 목록을 다시 받음
const useRefreshAfterAdd = (projectId: number | undefined) => {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: documentKeys.all }),
      projectId !== undefined &&
        queryClient.invalidateQueries({
          queryKey: requirementKeys.lists(projectId),
        }),
    ]);
};

// REQ-04
export const useAddRequirement = (projectId: number | undefined) => {
  const refresh = useRefreshAfterAdd(projectId);
  return useMutation({
    mutationFn: (request: RequirementAddRequest) =>
      requirementApi.addRequirement(projectId ?? 0, request),
    onSuccess: refresh,
  });
};

// REQ-06
export const useUndoAddRequirement = (projectId: number | undefined) => {
  const refresh = useRefreshAfterAdd(projectId);
  return useMutation({
    mutationFn: (requirementId: number) =>
      requirementApi.undoAdd(requirementId),
    onSuccess: refresh,
  });
};

// ISS-12. 검색어가 있을 때만
export const useRequirementSearch = (
  projectId: number | undefined,
  q: string,
) =>
  useQuery({
    queryKey: requirementKeys.search(projectId ?? 0, q),
    queryFn: () => requirementApi.searchRequirements(projectId ?? 0, q),
    enabled: projectId !== undefined && q !== '',
    placeholderData: keepPreviousData,
  });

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
    // 바꾼 값을 바로 보여 주고(예전 값이 잠깐 다시 보이지 않게), 목록 · 상세를 다시 불러온 뒤에 끝남
    onSuccess: ({ requirementId, priority, priorityConfirmed }) => {
      const patch = <T extends { requirementId: number }>(item: T): T =>
        item.requirementId === requirementId
          ? { ...item, priority, priorityConfirmed }
          : item;
      if (projectId !== undefined) {
        queryClient.setQueriesData<RequirementListResponse>(
          { queryKey: requirementKeys.lists(projectId) },
          (list) => list && { ...list, items: list.items.map(patch) },
        );
      }
      queryClient.setQueryData<RequirementDetail>(
        requirementKeys.detail(requirementId),
        (detail) => detail && patch(detail),
      );
      return Promise.all([
        projectId !== undefined &&
          queryClient.invalidateQueries({
            queryKey: requirementKeys.lists(projectId),
          }),
        queryClient.invalidateQueries({
          queryKey: requirementKeys.detail(requirementId),
        }),
      ]);
    },
  });
};
