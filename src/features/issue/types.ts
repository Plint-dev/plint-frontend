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
export type IssueSource = 'AI' | 'FEEDBACK' | 'MANUAL';
// 서버 탐지 유형 (화면에서는 toConflictType으로 바꿔 보여 줌)
export type IssueDetectType = string;
export type IssueListTab = 'PENDING' | 'MINE' | 'REQUESTED_TO_ME' | 'ALL';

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
  name: string;
  jobs: Job[];
  body: string;
  answeredAt: string;
  // 내 의견이고 아직 결정 전
  editable: boolean;
}

export interface IssueDetail {
  issueId: number;
  label: string;
  title: string;
  detectType: IssueDetectType | null;
  severity: IssueSeverity | null;
  issueType: IssueType;
  status: IssueStatus;
  summary: string | null;
  description: string | null;
  requirements: { requirementId: number; label: string; text: string }[];
  opinions: { answered: number; requested: number; items: IssueOpinionItem[] };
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
