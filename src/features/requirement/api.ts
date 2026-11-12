import { http } from '@/lib/axios';

import type {
  PriorityUpdateResponse,
  RequirementAddRequest,
  RequirementAddResponse,
  RequirementPrecheckResponse,
  RequirementDetail,
  RequirementListParams,
  RequirementListResponse,
  RequirementPriority,
  RequirementSearchResponse,
} from '@/features/requirement/types';

export const requirementApi = {
  // REQ-01 요구사항 목록 (기획 직무만, 최신 버전 기준). 여러 값은 priority=A&priority=B로
  getRequirements: (projectId: number, params: RequirementListParams) =>
    http.get<RequirementListResponse>(`/projects/${projectId}/requirements`, {
      params,
      paramsSerializer: { indexes: null },
    }),
  // ISS-12 요구사항 검색 (q는 문장 · R-번호, 비우면 400)
  searchRequirements: (projectId: number, q: string) =>
    http.get<RequirementSearchResponse>(
      `/projects/${projectId}/requirements/search`,
      { params: { q } },
    ),
  // REQ-02 요구사항 상세
  getRequirement: (requirementId: number) =>
    http.get<RequirementDetail>(`/requirements/${requirementId}`),
  // REQ-03 우선순위 변경 (관리자 기획자만). 고르면 AI 추천이 확정값이 됨
  updatePriority: (requirementId: number, priority: RequirementPriority) =>
    http.patch<PriorityUpdateResponse>(`/requirements/${requirementId}`, {
      priority,
    }),
  // REQ-05 사전 충돌 검사 (관리자 기획자만, AI가 최신 버전 요구사항과 비교)
  precheck: (projectId: number, text: string) =>
    http.post<RequirementPrecheckResponse>(
      `/projects/${projectId}/requirements/precheck`,
      { text },
    ),
  // REQ-04 원문에서 요구사항 추가 (관리자 기획자만). 그날의 작은 버전이 생김
  addRequirement: (projectId: number, request: RequirementAddRequest) =>
    http.post<RequirementAddResponse>(
      `/projects/${projectId}/requirements`,
      request,
    ),
  // REQ-06 추가 되돌리기 (추가 후 3초 안에만)
  undoAdd: (requirementId: number) =>
    http.delete<void>(`/requirements/${requirementId}`),
};
