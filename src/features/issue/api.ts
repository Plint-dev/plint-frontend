import { http } from '@/lib/axios';

import type {
  DecisionRequest,
  DecisionResponse,
  IssueCreateRequest,
  IssueCreateResponse,
  IssueDetail,
  IssueListParams,
  IssueListResponse,
  IssueOptions,
  IssueUpdateRequest,
  IssueUpdateResponse,
  MyOpinionRequest,
  OpinionCandidates,
  OpinionRequestCreate,
  OpinionWriteResponse,
} from '@/features/issue/types';

export const issueApi = {
  // ISS-01 이슈 목록 (팀 멤버 누구나)
  getIssues: (projectId: number, params: IssueListParams) =>
    // 여러 값은 status=A&status=B (indexes: null)
    http.get<IssueListResponse>(`/projects/${projectId}/issues`, {
      params,
      paramsSerializer: { indexes: null },
    }),
  // ISS-02 이슈 올리기
  createIssue: (projectId: number, request: IssueCreateRequest) =>
    http.post<IssueCreateResponse>(`/projects/${projectId}/issues`, request),
  // ISS-03 이슈 상세
  getIssue: (issueId: number) => http.get<IssueDetail>(`/issues/${issueId}`),
  // ISS-04 담당자 · 기한 · 타입 변경
  updateIssue: (issueId: number, request: IssueUpdateRequest) =>
    http.patch<IssueUpdateResponse>(`/issues/${issueId}`, request),
  // ISS-05 AI 참고 선택지 (처음 열면 만들기 시작)
  getOptions: (issueId: number) =>
    http.get<IssueOptions>(`/issues/${issueId}/options`),
  // ISS-06 의견 요청 대상 추천
  getOpinionCandidates: (issueId: number) =>
    http.get<OpinionCandidates>(`/issues/${issueId}/opinion-candidates`),
  // ISS-07 의견 요청 보내기 (관리자)
  requestOpinions: (issueId: number, request: OpinionRequestCreate) =>
    http.post<{ requestId: number }>(
      `/issues/${issueId}/opinion-requests`,
      request,
    ),
  // ISS-09 의견 보내기 (요청받은 사람만)
  writeOpinion: (issueId: number, body: string) =>
    http.post<OpinionWriteResponse>(`/issues/${issueId}/opinions`, { body }),
  // ISS-11 의견 수정 (내 의견, 결정 전까지)
  editOpinion: (opinionId: number, body: string) =>
    http.patch<OpinionWriteResponse>(`/opinions/${opinionId}`, { body }),
  // ISS-10 결정
  decide: (issueId: number, request: DecisionRequest) =>
    http.post<DecisionResponse>(`/issues/${issueId}/decision`, request),
  // ISS-08 나에게 온 의견 요청 조회 (안 쓴 것 먼저)
  getMyOpinionRequests: (projectId: number) =>
    http.get<MyOpinionRequest[]>('/me/opinion-requests', {
      params: { projectId },
    }),
};
