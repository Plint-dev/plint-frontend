import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { documentApi } from '@/features/document/api';
import { issueApi } from '@/features/issue/api';
import { teamKeys } from '@/features/team/hooks';

import type {
  DecisionRequest,
  IssueCreateRequest,
  IssueDetail,
  IssueListParams,
  IssueUpdateRequest,
  OpinionRequestCreate,
} from '@/features/issue/types';

export const issueKeys = {
  all: ['issue'] as const,
  lists: (projectId: number) => [...issueKeys.all, 'list', projectId] as const,
  list: (projectId: number, params: IssueListParams) =>
    [...issueKeys.lists(projectId), params] as const,
  detail: (issueId: number) => [...issueKeys.all, 'detail', issueId] as const,
  options: (issueId: number) => [...issueKeys.all, 'options', issueId] as const,
  candidates: (issueId: number) =>
    [...issueKeys.all, 'candidates', issueId] as const,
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

// AI 참고 선택지를 만드는 동안 다시 부르는 간격 · 최대 횟수 (약 3분, 그 뒤엔 다시 열 때 확인)
const OPTIONS_POLL_MS = 2000;
const OPTIONS_MAX_POLLS = 90;

// ISS-05. 만드는 중(GENERATING)이면 끝날 때까지 다시 부름 (결정된 이슈는 서버가 새로 만들지 않음)
export const useIssueOptions = (issueId: number) =>
  useQuery({
    queryKey: issueKeys.options(issueId),
    queryFn: () => issueApi.getOptions(issueId),
    refetchInterval: (query) =>
      query.state.data?.status === 'GENERATING' &&
      query.state.dataUpdateCount < OPTIONS_MAX_POLLS
        ? OPTIONS_POLL_MS
        : false,
  });

// 실패한 AI 선택지 다시 만들기 (DOC-09 AI 작업 다시 시도) → 다시 불러와 GENERATING부터
export const useRetryIssueOptions = (issueId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (jobId: number) => documentApi.retryAiJob(jobId),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: issueKeys.options(issueId) }),
  });
};

// ISS-06. 의견 요청 창을 열 때만
export const useOpinionCandidates = (issueId: number, isEnabled: boolean) =>
  useQuery({
    queryKey: issueKeys.candidates(issueId),
    queryFn: () => issueApi.getOpinionCandidates(issueId),
    enabled: isEnabled,
    staleTime: 0,
  });

// 상세 · 목록 · 홈을 다시 불러옴 (의견 · 결정 뒤)
const useRefreshIssue = (issueId: number, projectId?: number) => {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: issueKeys.detail(issueId) }),
      projectId !== undefined &&
        queryClient.invalidateQueries({ queryKey: issueKeys.lists(projectId) }),
      projectId !== undefined &&
        queryClient.invalidateQueries({ queryKey: teamKeys.home(projectId) }),
      projectId !== undefined &&
        queryClient.invalidateQueries({
          queryKey: issueKeys.myOpinionRequests(projectId),
        }),
    ]);
};

// ISS-07
export const useRequestOpinions = (issueId: number, projectId?: number) => {
  const refresh = useRefreshIssue(issueId, projectId);
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (request: OpinionRequestCreate) =>
      issueApi.requestOpinions(issueId, request),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: issueKeys.candidates(issueId),
      });
      return refresh();
    },
  });
};

// ISS-09
export const useWriteOpinion = (issueId: number, projectId?: number) => {
  const refresh = useRefreshIssue(issueId, projectId);
  return useMutation({
    mutationFn: (body: string) => issueApi.writeOpinion(issueId, body),
    onSuccess: () => refresh(),
  });
};

// ISS-11
export const useEditOpinion = (issueId: number, projectId?: number) => {
  const refresh = useRefreshIssue(issueId, projectId);
  return useMutation({
    mutationFn: ({ opinionId, body }: { opinionId: number; body: string }) =>
      issueApi.editOpinion(opinionId, body),
    onSuccess: () => refresh(),
  });
};

// ISS-10
export const useDecideIssue = (issueId: number, projectId?: number) => {
  const refresh = useRefreshIssue(issueId, projectId);
  return useMutation({
    mutationFn: (request: DecisionRequest) => issueApi.decide(issueId, request),
    onSuccess: () => refresh(),
  });
};
