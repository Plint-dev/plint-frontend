import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { documentApi } from '@/features/document/api';
import { taskApi } from '@/features/task/api';

import type { TaskCreateRequest, TaskListParams } from '@/features/task/types';

// AI가 첫 태스크를 만드는 중인데 jobId를 모를 때(새로고침 등) 목록을 다시 부르는 간격
const GENERATING_POLL_MS = 3000;

export const taskKeys = {
  all: ['task'] as const,
  lists: (projectId: number) => [...taskKeys.all, 'list', projectId] as const,
  list: (projectId: number, params: TaskListParams) =>
    [...taskKeys.lists(projectId), params] as const,
  pendingUpdates: (projectId: number) =>
    [...taskKeys.all, 'pendingUpdates', projectId] as const,
};

// TSK-02. 조건을 바꾸는 동안 이전 목록을 보여 줌. isWaiting이면 첫 태스크가 생길 때까지 다시 부름
export const useTasks = (
  projectId: number,
  params: TaskListParams,
  { isEnabled = true, isWaiting = false } = {},
) =>
  useQuery({
    queryKey: taskKeys.list(projectId, params),
    queryFn: () => taskApi.getTasks(projectId, params),
    enabled: isEnabled,
    placeholderData: keepPreviousData,
    refetchInterval: (query) =>
      isWaiting && !query.state.data?.generated ? GENERATING_POLL_MS : false,
  });

// TSK-06. AI가 갱신안을 만드는 중이면 끝날 때까지 다시 부름
export const usePendingUpdates = (projectId: number, isEnabled = true) =>
  useQuery({
    queryKey: taskKeys.pendingUpdates(projectId),
    queryFn: () => taskApi.getPendingUpdates(projectId),
    enabled: isEnabled,
    refetchInterval: (query) =>
      query.state.data?.generating ? GENERATING_POLL_MS : false,
  });

// TSK-01 시작 · 실패한 작업 다시 시도(DOC-09). 진행은 useAiJob(DOC-08)으로 확인
export const useGenerateTasks = (projectId: number) =>
  useMutation({
    mutationFn: (failedJobId?: number) =>
      failedJobId === undefined
        ? taskApi.generate(projectId)
        : documentApi.retryAiJob(failedJobId),
  });

// AI 작업이 끝나면 목록 · 갱신안을 새로 불러옴
export const useRefreshTasks = (projectId: number) => {
  const queryClient = useQueryClient();
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: taskKeys.lists(projectId) }),
      queryClient.invalidateQueries({
        queryKey: taskKeys.pendingUpdates(projectId),
      }),
    ]);
};

// TSK-03. 만든 뒤 목록을 다시 불러온 다음 끝남 (새 태스크를 바로 강조할 수 있게)
export const useCreateTask = (projectId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (request: TaskCreateRequest) =>
      taskApi.createTask(projectId, request),
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: taskKeys.lists(projectId) }),
  });
};
