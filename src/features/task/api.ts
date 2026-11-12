import { http } from '@/lib/axios';

import type { AnalyzeResponse } from '@/features/document/types';
import type {
  TaskCreateRequest,
  TaskCreateResponse,
  TaskListParams,
  TaskListResponse,
  TaskUpdatePendingResponse,
} from '@/features/task/types';

export const taskApi = {
  // TSK-01 AI 첫 태스크 만들기 (202 + jobId, 진행은 DOC-08로 확인)
  generate: (projectId: number) =>
    http.post<AnalyzeResponse>(`/projects/${projectId}/tasks/generate`),
  // TSK-02 태스크 목록. 여러 값은 roles=A&roles=B로
  getTasks: (projectId: number, params: TaskListParams) =>
    http.get<TaskListResponse>(`/projects/${projectId}/tasks`, {
      params,
      paramsSerializer: { indexes: null },
    }),
  // TSK-03 태스크 추가 (AI 첫 태스크를 만든 뒤에만)
  createTask: (projectId: number, request: TaskCreateRequest) =>
    http.post<TaskCreateResponse>(`/projects/${projectId}/tasks`, request),
  // TSK-06 대기 중 갱신안 · 지난번에 뺀 항목
  getPendingUpdates: (projectId: number) =>
    http.get<TaskUpdatePendingResponse>(`/projects/${projectId}/task-updates`),
};
