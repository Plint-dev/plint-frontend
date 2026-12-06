import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { figmaApi } from '@/features/figma/api';

import type { FigmaLinkListParams } from '@/features/figma/types';

export const figmaKeys = {
  all: ['figma'] as const,
  lists: (projectId: number) => [...figmaKeys.all, 'list', projectId] as const,
  list: (projectId: number, params: FigmaLinkListParams) =>
    [...figmaKeys.lists(projectId), params] as const,
  detail: (figmaLinkId: number) =>
    [...figmaKeys.all, 'detail', figmaLinkId] as const,
};

// FIG-02. 필터 · 검색을 바꾸는 동안 이전 목록을 보여 줌
export const useFigmaLinks = (
  projectId: number | undefined,
  params: FigmaLinkListParams,
) =>
  useQuery({
    queryKey: figmaKeys.list(projectId ?? 0, params),
    queryFn: () => figmaApi.getLinks(projectId ?? 0, params),
    enabled: projectId !== undefined,
    placeholderData: keepPreviousData,
  });

// FIG-03
export const useFigmaLink = (figmaLinkId: number) =>
  useQuery({
    queryKey: figmaKeys.detail(figmaLinkId),
    queryFn: () => figmaApi.getLink(figmaLinkId),
    enabled: Number.isFinite(figmaLinkId),
  });

// FIG-01. 링크 추가 창에서 붙여 넣은 링크를 확인 (저장 안 함). 같은 링크는 다시 묻지 않음
export const useFigmaPreview = (projectId: number | undefined, url: string) =>
  useQuery({
    queryKey: [...figmaKeys.all, 'preview', projectId ?? 0, url] as const,
    queryFn: () => figmaApi.preview(projectId ?? 0, url),
    enabled: projectId !== undefined && url !== '',
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

// FIG-04 · 05 · 06. 끝나면 목록 · 보기를 다시 받음
export const useFigmaMutations = (projectId: number | undefined) => {
  const queryClient = useQueryClient();
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: figmaKeys.all });

  const createLink = useMutation({
    mutationFn: (body: { url: string; name?: string }) =>
      figmaApi.createLink(projectId ?? 0, body),
    onSuccess: refresh,
  });
  const renameLink = useMutation({
    mutationFn: ({
      figmaLinkId,
      name,
    }: {
      figmaLinkId: number;
      name: string;
    }) => figmaApi.renameLink(figmaLinkId, name),
    onSettled: refresh,
  });
  const deleteLink = useMutation({
    mutationFn: figmaApi.deleteLink,
    onSuccess: (_, figmaLinkId) => {
      queryClient.removeQueries({ queryKey: figmaKeys.detail(figmaLinkId) });
      void queryClient.invalidateQueries({
        queryKey: figmaKeys.lists(projectId ?? 0),
      });
    },
  });

  return { createLink, renameLink, deleteLink };
};
