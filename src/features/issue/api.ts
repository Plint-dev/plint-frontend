import { http } from '@/lib/axios';

import type {
  IssueCreateRequest,
  IssueCreateResponse,
  IssueDetail,
  IssueListParams,
  IssueListResponse,
  IssueUpdateRequest,
  IssueUpdateResponse,
  MyOpinionRequest,
} from '@/features/issue/types';

export const issueApi = {
  // ISS-01 이슈 목록 (팀 멤버 누구나)
  getIssues: (projectId: number, params: IssueListParams) =>
    http.get<IssueListResponse>(`/projects/${projectId}/issues`, { params }),
  // ISS-02 이슈 올리기
  createIssue: (projectId: number, request: IssueCreateRequest) =>
    http.post<IssueCreateResponse>(`/projects/${projectId}/issues`, request),
  // ISS-03 이슈 상세
  getIssue: (issueId: number) => http.get<IssueDetail>(`/issues/${issueId}`),
  // ISS-04 담당자 · 기한 · 타입 변경
  updateIssue: (issueId: number, request: IssueUpdateRequest) =>
    http.patch<IssueUpdateResponse>(`/issues/${issueId}`, request),
  // ISS-08 나에게 온 의견 요청 조회 (안 쓴 것 먼저)
  getMyOpinionRequests: (projectId: number) =>
    http.get<MyOpinionRequest[]>('/me/opinion-requests', {
      params: { projectId },
    }),
};
