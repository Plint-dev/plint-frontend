import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { issueApi } from '@/features/issue/api';
import { teamKeys } from '@/features/team/hooks';

import type {
  IssueCreateRequest,
  IssueDetail,
  IssueListParams,
  IssueUpdateRequest,
} from '@/features/issue/types';

export const issueKeys = {
  all: ['issue'] as const,
  lists: (projectId: number) => [...issueKeys.all, 'list', projectId] as const,
  list: (projectId: number, params: IssueListParams) =>
    [...issueKeys.lists(projectId), params] as const,
  detail: (issueId: number) => [...issueKeys.all, 'detail', issueId] as const,
  myOpinionRequests: (projectId: number) =>
    [...issueKeys.all, 'myOpinionRequests', projectId] as const,
};

// ISS-01. 조건 · 페이지를 바꾸는 동안 이전 목록을 보여 줌
export const useIssues = (
  projectId: number | undefined,
  params: IssueListParams,
) =>
  useQuery({
    queryKey: issueKeys.list(projectId ?? 0, params),
    queryFn: () => issueApi.getIssues(projectId ?? 0, params),
    enabled: projectId !== undefined,
    placeholderData: keepPreviousData,
  });

// ISS-03
export const useIssue = (issueId: number) =>
  useQuery({
    queryKey: issueKeys.detail(issueId),
    queryFn: () => issueApi.getIssue(issueId),
  });

// ISS-02. 올리면 목록 · 홈(결정할 이슈)을 다시 불러옴
export const useCreateIssue = (projectId: number | undefined) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: IssueCreateRequest) =>
      issueApi.createIssue(projectId ?? 0, request),
    onSuccess: () => {
      if (projectId === undefined) return;
      void queryClient.invalidateQueries({
        queryKey: issueKeys.lists(projectId),
      });
      void queryClient.invalidateQueries({
        queryKey: teamKeys.home(projectId),
      });
    },
  });
};

// ISS-04. 바꾼 값을 상세에 바로 넣고 목록은 다시 불러옴
export const useUpdateIssue = (issueId: number, projectId?: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: IssueUpdateRequest) =>
      issueApi.updateIssue(issueId, request),
    onSuccess: ({ assignee, deadline, issueType }) => {
      queryClient.setQueryData<IssueDetail>(
        issueKeys.detail(issueId),
        (detail) => detail && { ...detail, assignee, deadline, issueType },
      );
      if (projectId !== undefined) {
        void queryClient.invalidateQueries({
          queryKey: issueKeys.lists(projectId),
        });
      }
    },
  });
};

export const useMyOpinionRequests = (projectId: number | undefined) =>
  useQuery({
    queryKey: issueKeys.myOpinionRequests(projectId ?? 0),
    queryFn: () => issueApi.getMyOpinionRequests(projectId ?? 0),
    enabled: projectId !== undefined,
  });
