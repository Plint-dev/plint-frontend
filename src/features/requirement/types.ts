import type { Field } from '@/types/code';

// 백엔드 requirement DTO와 같은 필드 이름

export type RequirementPriority = 'MUST' | 'SHOULD' | 'COULD' | 'EXCLUDED';
export type RequirementChange = 'MODIFIED' | 'ADDED' | 'DELETED';
export type RequirementSort = 'docOrder' | 'recentChange' | 'issueCount';

// REQ-01 목록 조건. page는 1부터
export interface RequirementListParams {
  // 문장 · R-번호 (띄어쓰기는 AND)
  q?: string;
  field?: Field;
  section?: string;
  priority?: RequirementPriority[];
  // DELETED를 넣을 때만 최신 버전에서 빠진 요구사항이 나옴
  change?: RequirementChange[];
  sort: RequirementSort;
  page: number;
  size: number;
}

export interface RequirementListItem {
  requirementId: number;
  label: string;
  text: string;
  fields: Field[];
  // AI가 아직 정하지 못했으면 null
  priority: RequirementPriority | null;
  // false면 AI가 정한 값 (화면에 '확인 전')
  priorityConfirmed: boolean;
  // 미결 이슈 수
  issueCount: number;
  // 최신 버전에서 빠진 요구사항
  deleted: boolean;
}

export interface RequirementListResponse {
  items: RequirementListItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  // 결과가 0개일 때 SEARCH(검색어) · FILTER(필터) 때문인지, 아니면 null
  emptyReason: 'SEARCH' | 'FILTER' | null;
}

// REQ-02 상세
export interface RequirementDetail {
  requirementId: number;
  label: string;
  text: string;
  // 직전 문장 (바뀐 적 없으면 null)
  previous: { version: string; text: string } | null;
  // 문장을 바꾼 결정 (없으면 null). decidedAt은 날짜(YYYY-MM-DD)
  decision: { label: string; decidedAt: string; reason: string } | null;
  // 들어 있는 섹션 제목
  section: string | null;
  // 원문(이 문장이 든 버전) 안 시작 위치. 원문 검토에서 이 문장으로 이동할 때 씀 (모르면 null)
  start?: number | null;
  // 원문 안 끝 위치 (포함하지 않음, 모르면 null)
  end?: number | null;
  fields: Field[];
  priority: RequirementPriority | null;
  priorityConfirmed: boolean;
  deleted: boolean;
  openIssueIds: number[];
}

// REQ-03 우선순위 변경 · 확정
export interface PriorityUpdateResponse {
  requirementId: number;
  priority: RequirementPriority;
  priorityConfirmed: boolean;
}

// ISS-12 이슈에 연결할 요구사항 찾기 (팀 멤버 누구나, 최신 버전 · 문서 순)
export interface RequirementSearchItem {
  requirementId: number;
  label: string;
  text: string;
  section: string | null;
}

export interface RequirementSearchResponse {
  total: number;
  items: RequirementSearchItem[];
}

// REQ-05 사전 충돌 검사 (conflict가 false면 with · reason은 null)
export interface RequirementPrecheckResponse {
  conflict: boolean;
  with: { requirementId: number; label: string; text: string } | null;
  reason: string | null;
}

// REQ-04 원문에서 요구사항 추가. 위치는 최신 버전 원문 기준 (end는 포함하지 않음)
export interface RequirementAddRequest {
  versionId: number;
  start: number;
  end: number;
  text: string;
  reason: string;
  fields: Field[];
  // DOC-04에서 받은 원문 번호. 그 사이 원문이 바뀌었으면 409 REQ_409_CONTENT_CHANGED
  contentRevision?: number;
}

export interface RequirementAddResponse {
  requirementId: number;
  label: string;
  // 요구사항이 들어간 버전 (그날 생긴 작은 버전)
  versionId: number;
  version: string;
  // 되돌릴 수 있는 시각 (ISO, 추가 후 3초)
  undoUntil: string;
}
