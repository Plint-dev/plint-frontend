import type { Job } from '@/types/code';

// 백엔드 issue DTO와 같은 필드 이름

// ISS-08 나에게 온 의견 요청
export interface MyOpinionRequest {
  opinionId: number;
  issueId: number;
  label: string;
  title: string;
  // 요청한 관리자
  requester: string;
  // 요청할 때 쓴 질문
  content: string | null;
  deadline: string | null;
  answered: boolean;
}

export type IssueType = 'PLANNING' | 'POLICY' | 'DESIGN' | 'DEV' | 'QA';
export type IssueSeverity = 'HIGH' | 'MEDIUM' | 'LOW';
// 결정 대기 = DISCUSSION · REQUESTING · HELD
export type IssueStatus =
  | 'DISCUSSION'
  | 'REQUESTING'
  | 'HELD'
  | 'APPROVED'
  | 'REJECTED'
  | 'APPLIED'
  | 'CLOSED';

// 종료된 이유 (팀 규칙 바뀜 · 요구사항 바뀜 · 요구사항 삭제 · 해결)
export type IssueCloseReason =
  'RULE_CHANGED' | 'REQ_REPLACED' | 'REQ_DELETED' | 'RESOLVED';
export type IssueSource = 'AI' | 'FEEDBACK' | 'MANUAL';
// 서버 탐지 유형 (화면에서는 toConflictType으로 바꿔 보여 줌)
export type IssueDetectType = string;
// REQUESTING: 의견 요청 중 (관리자 탭)
export type IssueListTab =
  'PENDING' | 'DECIDED' | 'REQUESTING' | 'MINE' | 'REQUESTED_TO_ME' | 'ALL';

export interface IssuePerson {
  userId: number;
  name: string;
}

// ISS-01 목록 조건. page는 1부터. 결정 기한이 가까운 순
export interface IssueListParams {
  tab: IssueListTab;
  source?: IssueSource;
  // 제목 · R-번호 (띄어쓰기는 AND)
  q?: string;
  requirementId?: number;
  // 여러 값(같은 필터 OR · 필터끼리 AND). 탭 안에서 더 좁히고 탭 개수에도 적용
  issueType?: IssueType[];
  // 서버 탐지 유형 (NUMERIC · PRIORITY는 화면 표기와 이름이 다름)
  detectType?: string[];
  severity?: IssueSeverity[];
  status?: IssueStatus[];
  // 담당자 userId · me(나) · none(담당자 없음)
  assignee?: string[];
  page: number;
  size: number;
}

export interface IssueListItem {
  issueId: number;
  label: string;
  title: string;
  issueType: IssueType;
  detectType: IssueDetectType | null;
  severity: IssueSeverity | null;
  status: IssueStatus;
  assignee: IssuePerson | null;
  // MEMBER면 name
  requester: { kind: 'AI' | 'FEEDBACK' | 'MEMBER'; name: string | null };
  deadline: string | null;
  // 기한까지 남은 일수 (지나면 음수, 기한 없으면 null)
  dDay: number | null;
}

export interface IssueListResponse {
  // 탭별 개수 (검색 · 출처 조건을 적용한 뒤)
  tabs: Record<IssueListTab, number>;
  items: IssueListItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

// ISS-02 이슈 올리기. 담당자를 비우면 서버 기본 담당자 규칙
export interface IssueCreateRequest {
  title: string;
  issueType: IssueType;
  requirementIds?: number[];
  assigneeId?: number;
  // YYYY-MM-DD
  deadline?: string;
  description?: string;
  feedbackId?: number;
  // 원문에서 고른 문장 (최신 버전만)
  quote?: {
    versionId: number;
    start: number;
    end: number;
    text: string;
    proposedText?: string;
  };
}

export interface IssueCreateResponse {
  issueId: number;
  label: string;
  status: IssueStatus;
  assignee: IssuePerson | null;
}

// ISS-03 상세
export interface IssueOpinionItem {
  opinionId: number;
  // 어느 요청에 대한 답인지 (opinions.requests[].opinionRequestId)
  opinionRequestId: number;
  name: string;
  jobs: Job[];
  body: string;
  answeredAt: string;
  // 고친 시각 (고친 적 없으면 null)
  editedAt: string | null;
  // 내 의견이고 아직 결정 전
  editable: boolean;
}

// ISS-03 보낸 의견 요청 (보낸 순). 받은 사람은 받은 순
export interface IssueOpinionRequest {
  opinionRequestId: number;
  requestedBy: string;
  content: string;
  deadline: string | null;
  requestedAt: string;
  recipients: {
    userId: number;
    name: string;
    jobs: Job[];
    answered: boolean;
  }[];
}

export interface IssueDetail {
  issueId: number;
  label: string;
  title: string;
  detectType: IssueDetectType | null;
  severity: IssueSeverity | null;
  issueType: IssueType;
  status: IssueStatus;
  // 종료된 이유 (종료 전 null)
  closeReason: IssueCloseReason | null;
  summary: string | null;
  description: string | null;
  requirements: { requirementId: number; label: string; text: string }[];
  opinions: {
    answered: number;
    requested: number;
    items: IssueOpinionItem[];
    requests: IssueOpinionRequest[];
  };
  assignee: IssuePerson | null;
  // 올린 사람 (AI 이슈는 null)
  requester: IssuePerson | null;
  source: IssueSource;
  deadline: string | null;
  quote: {
    versionId: number;
    start: number;
    end: number;
    text: string;
    proposedText: string | null;
  } | null;
  // 이 이슈 결정을 기다리는 태스크 (결정 후엔 빈 목록)
  blockedTasks: string[];
  // 나에게 온 의견 요청 (없으면 null)
  myRequest: {
    opinionRequestId: number;
    requestedBy: string;
    content: string | null;
    deadline: string | null;
    answered: boolean;
  } | null;
  // 결정 내용 (결정 전 null)
  decision: {
    result: string;
    reason: string | null;
    decidedAt: string;
    decidedBy: string;
    // 수정안을 반영한 작은 버전 (v2.1). 문장 그대로 승인 · 반려 · 보류면 null
    appliedVersion: string | null;
    // 고른 참고 선택지 (label A · B)
    option: { label: string; title: string } | null;
    // 바꾼 문장 (label R-12). 문장 그대로 승인 · 반려 · 보류면 빈 목록
    changes: { label: string; beforeText: string; afterText: string }[];
  } | null;
  permissions: {
    canDecide: boolean;
    canRequestOpinion: boolean;
    canWriteOpinion: boolean;
  };
}

// ISS-04 담당자 · 기한 · 타입 변경 (관리자만, 결정 전). 보낸 칸만 바뀜
export interface IssueUpdateRequest {
  assigneeId?: number;
  deadline?: string;
  issueType?: IssueType;
}

export interface IssueUpdateResponse {
  issueId: number;
  assignee: IssuePerson | null;
  deadline: string | null;
  issueType: IssueType;
}

// ISS-05 AI 참고 선택지. GENERATING · FAILED면 perspectives · items는 빈 목록
export type IssueOptionsStatus = 'READY' | 'GENERATING' | 'FAILED';
export type PerspectiveView = 'UX' | 'DEV' | 'SECURITY' | 'PLANNING';

export interface IssueOptions {
  status: IssueOptionsStatus;
  // GENERATING · FAILED일 때 AI 작업 ID (다시 시도용)
  jobId: number | null;
  // position: 그 관점의 입장 · risk: 가장 걱정하는 위험
  perspectives: { view: PerspectiveView; position: string; risk: string }[];
  // order: A, B, C
  items: {
    optionId: number;
    order: string;
    title: string;
    pros: string[];
    cons: string[];
  }[];
}

// ISS-06 의견 요청 대상 추천
export interface OpinionCandidate {
  userId: number;
  name: string;
  jobs: Job[];
  fields: string[];
  // 이 이슈에서 의견을 요청받은 적 있는지
  alreadyRequested: boolean;
  // 이 이슈에 의견을 보낸 적 있는지 (못 고름)
  answered: boolean;
}

export interface OpinionCandidates {
  // 이슈와 같은 분야 (없으면 이슈 타입에 맞는 직무)
  recommended: OpinionCandidate[];
  members: OpinionCandidate[];
}

// ISS-07 의견 요청 보내기 (관리자). deadline은 오늘부터 이슈 결정 기한까지 (없으면 기한 없음)
export interface OpinionRequestCreate {
  userIds: number[];
  content: string;
  deadline?: string;
}

// ISS-10 결정. 요구사항이 걸린 이슈를 승인할 때 changes 필수, 그 밖에는 보내지 않음
export type DecisionResult = 'APPROVED' | 'REJECTED' | 'HELD';

export interface DecisionRequest {
  result: DecisionResult;
  reason: string;
  optionId?: number;
  changes?: { requirementId: number; afterText: string }[];
}

export interface DecisionResponse {
  decisionId: number;
  issueStatus: DecisionResult;
  // 원문 반영 · 재검증 · 태스크 갱신은 백엔드에서 아직 없어 늘 null
  appliedVersion: string | null;
  reverifyJobId: number | null;
  taskUpdateBatchId: number | null;
}

// ISS-09 의견 보내기 · ISS-11 의견 수정
export interface OpinionWriteResponse {
  opinionId: number;
  answeredAt: string;
}
