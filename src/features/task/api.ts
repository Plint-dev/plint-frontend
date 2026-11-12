import { http } from '@/lib/axios';

import type { AnalyzeResponse } from '@/features/document/types';
import type {
  AssigneeCandidate,
  GithubConnectRequest,
  GithubStatus,
  ProjectPullRequest,
  TaskDetail,
  TaskPatchRequest,
  TaskPatchResponse,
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
  // TSK-04 태스크 상세
  getTask: (taskId: number) => http.get<TaskDetail>(`/tasks/${taskId}`),
  // TSK-05 태스크 수정 (보낸 칸만). DONE은 연결 PR이 다 머지되지 않으면 409
  updateTask: (taskId: number, request: TaskPatchRequest) =>
    http.patch<TaskPatchResponse>(`/tasks/${taskId}`, request),
  // TSK-12 GitHub 연결 상태 (개발 직무만)
  getGithub: (projectId: number) =>
    http.get<GithubStatus>(`/projects/${projectId}/github`),
  // TSK-13 저장소 연결 (토큰으로 확인하고 웹훅 등록)
  connectGithub: (projectId: number, request: GithubConnectRequest) =>
    http.put<GithubStatus>(`/projects/${projectId}/github`, request),
  // TSK-14 연결 해제 (받은 PR 기록 · 태스크 연결은 남음)
  disconnectGithub: (projectId: number) =>
    http.delete<void>(`/projects/${projectId}/github`),
  // TSK-15 PR 목록. unlinked면 태스크에 연결 안 된 PR만
  getPullRequests: (projectId: number, unlinked: boolean) =>
    http.get<ProjectPullRequest[]>(`/projects/${projectId}/pull-requests`, {
      params: { unlinked },
    }),
  // TSK-16 PR 직접 연결
  linkPullRequest: (taskId: number, prId: number) =>
    http.post<void>(`/tasks/${taskId}/pull-requests`, { prId }),
  // TSK-17 PR 연결 끊기
  unlinkPullRequest: (taskId: number, prId: number) =>
    http.delete<void>(`/tasks/${taskId}/pull-requests/${prId}`),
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
