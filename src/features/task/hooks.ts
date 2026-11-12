import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { documentApi } from '@/features/document/api';
import { taskApi } from '@/features/task/api';

import type {
  TaskCreateRequest,
  TaskListParams,
  TaskUpdateDetail,
  TaskUpdateItemRequest,
} from '@/features/task/types';

// AI가 첫 태스크를 만드는 중인데 jobId를 모를 때(새로고침 등) 목록을 다시 부르는 간격
const GENERATING_POLL_MS = 3000;

export const taskKeys = {
  all: ['task'] as const,
  lists: (projectId: number) => [...taskKeys.all, 'list', projectId] as const,
  list: (projectId: number, params: TaskListParams) =>
    [...taskKeys.lists(projectId), params] as const,
  pendingUpdates: (projectId: number) =>
    [...taskKeys.all, 'pendingUpdates', projectId] as const,
  update: (batchId: number) => [...taskKeys.all, 'update', batchId] as const,
  candidates: (itemId: number) =>
    [...taskKeys.all, 'candidates', itemId] as const,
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

// TSK-07
export const useTaskUpdate = (batchId: number | undefined) =>
  useQuery({
    queryKey: taskKeys.update(batchId ?? 0),
    queryFn: () => taskApi.getUpdate(batchId ?? 0),
    enabled: batchId !== undefined,
  });

// TSK-08. 고른 처리 · 상태를 바로 보여 주고 상세를 다시 불러옴 (확인 종류 · 미룬 기간은 서버가 계산)
export const useHandleUpdateItem = (projectId: number, batchId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      itemId,
      request,
    }: {
      itemId: number;
      request: TaskUpdateItemRequest;
    }) => taskApi.handleItem(itemId, request),
    onSuccess: ({ itemId, status, action, proposed, remainingChecks }) => {
      queryClient.setQueryData<TaskUpdateDetail>(
        taskKeys.update(batchId),
        (detail) =>
          detail && {
            ...detail,
            remainingChecks,
            needsReview: detail.needsReview.map((item) =>
              item.itemId === itemId
                ? { ...item, status, action, proposed }
                : item,
            ),
            auto: detail.auto.map((group) => ({
              ...group,
              items: group.items.map((item) =>
                item.itemId === itemId ? { ...item, status, proposed } : item,
              ),
            })),
          },
      );
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: taskKeys.update(batchId) }),
        queryClient.invalidateQueries({
          queryKey: taskKeys.pendingUpdates(projectId),
        }),
      ]);
    },
  });
};

// TSK-09. 담당자가 없는 추가 항목만
export const useAssigneeCandidates = (itemId: number, isEnabled: boolean) =>
  useQuery({
    queryKey: taskKeys.candidates(itemId),
    queryFn: () => taskApi.getAssigneeCandidates(itemId),
    enabled: isEnabled,
  });

// TSK-10 · TSK-11. 적용 · 취소 뒤 목록 · 갱신안 · 상세를 다시 불러옴
const useRefreshUpdate = (projectId: number) => {
  const queryClient = useQueryClient();
  return (batchId: number) =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: taskKeys.lists(projectId) }),
      queryClient.invalidateQueries({
        queryKey: taskKeys.pendingUpdates(projectId),
      }),
      queryClient.invalidateQueries({ queryKey: taskKeys.update(batchId) }),
    ]);
};

export const useApplyUpdate = (projectId: number) => {
  const refresh = useRefreshUpdate(projectId);
  return useMutation({
    mutationFn: ({ batchId, force }: { batchId: number; force?: boolean }) =>
      taskApi.applyUpdate(batchId, force),
    onSuccess: ({ batchId }) => refresh(batchId),
  });
};

export const useUndoUpdate = (projectId: number) => {
  const refresh = useRefreshUpdate(projectId);
  return useMutation({
    mutationFn: taskApi.undoUpdate,
    onSuccess: ({ batchId }) => refresh(batchId),
  });
};
