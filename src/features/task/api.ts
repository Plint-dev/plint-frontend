import { http } from '@/lib/axios';

import type { AnalyzeResponse } from '@/features/document/types';
import type {
  AssigneeCandidate,
  TaskCreateRequest,
  TaskCreateResponse,
  TaskListParams,
  TaskListResponse,
  TaskUpdateApplyResponse,
  TaskUpdateDetail,
  TaskUpdateItemRequest,
  TaskUpdateItemResponse,
  TaskUpdatePendingResponse,
  TaskUpdateUndoResponse,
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
  // TSK-07 갱신안 상세
  getUpdate: (batchId: number) =>
    http.get<TaskUpdateDetail>(`/task-updates/${batchId}`),
  // TSK-08 항목 처리 (확인 · 빼기 · 다시 넣기 · 제안값 고치기)
  handleItem: (itemId: number, request: TaskUpdateItemRequest) =>
    http.patch<TaskUpdateItemResponse>(`/task-update-items/${itemId}`, request),
  // TSK-09 담당자 후보 (추가 항목만)
  getAssigneeCandidates: (itemId: number) =>
    http.get<AssigneeCandidate[]>(
      `/task-update-items/${itemId}/assignee-candidates`,
    ),
  // TSK-10 적용. force면 확인 항목이 남아도 제안대로
  applyUpdate: (batchId: number, force = false) =>
    http.post<TaskUpdateApplyResponse>(`/task-updates/${batchId}/apply`, {
      force,
    }),
  // TSK-11 적용 실행 취소 (적용하고 5초 안에만)
  undoUpdate: (batchId: number) =>
    http.post<TaskUpdateUndoResponse>(`/task-updates/${batchId}/undo`),
};
