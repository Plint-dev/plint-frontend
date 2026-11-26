import type { Field } from '@/types/code';
// PDF만, 50MB 이하 (서버 FILE_413_TOO_LARGE와 같은 기준)
export const MAX_FILE_SIZE = 50 * 1024 * 1024;

// 백엔드 document DTO와 같은 필드 이름

export type DocumentVersionStatus =
  'EXTRACTED' | 'CHECKING' | 'ANALYZING' | 'MATCHING' | 'READY' | 'FAILED';

// 올린 뒤 갈 화면: 표 · 2단 추출 확인 또는 바로 AI 분석
export type ProjectCreateNext = 'EXTRACTION_CHECK' | 'ANALYZE';

// DOC-01 프로젝트 만들기 · 첫 기획서 올리기. file(PDF) 또는 text 중 하나
export interface ProjectCreateRequest {
  teamId: number;
  // 1~100자
  name: string;
  file?: File;
  text?: string;
}

export interface ProjectCreateResponse {
  projectId: number;
  versionId: number;
  version: string;
  status: DocumentVersionStatus;
  // 확인할 표 · 2단 위치 수
  extractionChecks: number;
  next: ProjectCreateNext;
}

// 원문 (편집기 JSON). 지금은 문단만 옴 (PDF에서 옮긴 글 · 붙여넣은 글 한 줄씩)
export interface EditorText {
  type: 'text';
  text: string;
}

export interface EditorParagraph {
  type: 'paragraph';
  // 추출 확인 항목이 걸린 문단이면 그 항목 번호
  attrs?: { extractionCheck?: number };
  content?: EditorText[];
}

export interface EditorDoc {
  type: 'doc';
  attrs?: Record<string, unknown>;
  content: EditorParagraph[];
}

export type ExtractionCheckKind = 'TABLE' | 'TWO_COLUMN';
// EXCLUDED: 분석에서 뺌 (원문에는 남음)
export type ExtractionCheckStatus =
  'PENDING' | 'CONFIRMED' | 'EDITED' | 'EXCLUDED';

export interface ExtractionCheck {
  index: number;
  kind: ExtractionCheckKind;
  originalPage: number | null;
  // 원문 글자 위치 (확인할 문단이 지워졌으면 null)
  textStart: number | null;
  textEnd: number | null;
  status: ExtractionCheckStatus;
  // 붙여넣은 표: 서버가 '키: 값'으로 합치기 전 원래 줄들 (PDF · 옛 서버면 없음)
  originalText?: string | null;
}

// DOC-04 버전 원문
export interface VersionDetail {
  versionId: number;
  version: string;
  latest: boolean;
  // 이전 버전이면 true
  readOnly: boolean;
  status: DocumentVersionStatus;
  // 최상위 섹션 제목 (원문 순서)
  sections: string[];
  extractionChecks: ExtractionCheck[];
  content: EditorDoc;
  // 원본 PDF 10분 임시 링크 (붙여넣은 글이면 null)
  originalFileUrl: string | null;
  // 원문을 고칠 때마다 1씩 늘어남 (처음 0). 요구사항 추가 때 그대로 보내 위치 밀림을 막음
  // 옛 서버는 안 줌 → 없으면 보내지 않음
  contentRevision?: number;
  // 이 버전의 가장 최근 분석 작업 (진행률 · 실패 확인용, 분석 시작 전이면 null)
  analysisJobId?: number | null;
}

// DOC-05 추출 확인 · 원문 수정. content와 checks 중 하나 이상
// EXCLUDE: 분석에서 빼기(원문엔 남음) · INCLUDE: 되돌리기(PENDING으로)
export type ExtractionCheckAction =
  'CONFIRM' | 'EDIT' | 'REOPEN' | 'EXCLUDE' | 'INCLUDE';

export interface VersionEditRequest {
  content?: EditorDoc;
  checks?: { index: number; action: ExtractionCheckAction }[];
}

export interface VersionEditResponse {
  versionId: number;
  // 남은 항목이 있으면 CHECKING, 없으면 EXTRACTED
  status: DocumentVersionStatus;
  remainingChecks: number;
}

// DOC-06 추출 확인 중 파일 다시 올리기. file(PDF) 또는 text 중 하나
export interface VersionFileRequest {
  versionId: number;
  file?: File;
  text?: string;
}

export interface VersionFileResponse {
  versionId: number;
  version: string;
  status: DocumentVersionStatus;
  extractionChecks: number;
  next: ProjectCreateNext;
}

// AI 작업 (DOC-07 ~ 09)
export type AiJobKind =
  | 'DOC_ANALYZE'
  | 'REVERIFY'
  | 'VERSION_MATCH'
  | 'ISSUE_OPTIONS'
  | 'PRECHECK'
  | 'TASK_GENERATE'
  | 'TASK_UPDATE'
  | 'FEEDBACK_CLASSIFY'
  | 'RULE_RECHECK';
export type AiJobStatus = 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED';

export interface AnalyzeResponse {
  jobId: number;
  kind: AiJobKind;
  status: AiJobStatus;
}

export interface AiJob extends AnalyzeResponse {
  // 분석이면 버전 ID
  targetId: number;
  errorMessage: string | null;
  finishedAt: string | null;
  // 진행률 0~100 (기획서 분석 · 새 버전 매칭만 단계마다 오름, 그 외 작업은 끝나면 100)
  progress?: number;
}

// DOC-03 버전 목록
export type DocumentSource = 'UPLOAD' | 'PASTE' | 'DECISION' | 'MANUAL_ADD';

export interface VersionSummary {
  versionId: number;
  version: string;
  source: DocumentSource;
  createdAt: string;
  latest: boolean;
  // 새 버전 확인이 남은 버전은 false
  selectable: boolean;
}

// DOC-10 원문 검토. 위치(start · end)는 원문 블록을 줄바꿈으로 이은 글 기준
export type ReviewFieldFilter = 'ALL' | 'POLICY' | 'UX' | 'TECH';
export type ReviewStatusFilter = 'OPEN' | 'RESOLVED' | 'ALL';
export type IssueSeverity = 'HIGH' | 'MEDIUM' | 'LOW';
// 서버 탐지 유형 (화면 ConflictType과 이름이 다른 것: NUMERIC · PRIORITY)
export type DetectType =
  | 'CONTRADICTION'
  | 'NUMERIC'
  | 'PRIORITY'
  | 'AMBIGUOUS'
  | 'MISSING'
  | 'INFEASIBLE'
  | 'TEAM_RULE'
  | 'LEGAL';

export interface ReviewParams {
  field: ReviewFieldFilter;
  status: ReviewStatusFilter;
}

// 요구사항 밑줄
export interface ReviewMark {
  requirementId: number;
  label: string;
  start: number;
  end: number;
  // 이 요구사항이 걸린 패널 이슈 번호(no)
  issueNos: number[];
  // 이전 버전과 문장이 다름
  recentlyChanged: boolean;
  // 분야 필터에서 벗어나 흐리게
  dimmed: boolean;
}

// 문장을 골라 올린 이슈의 원문 위치
export interface ReviewQuoteMark {
  issueId: number;
  label: string;
  start: number;
  end: number;
  status: string;
}

export interface ReviewMissingNote {
  // 섹션 제목 (모르면 null)
  section: string | null;
  issueId: number;
  text: string;
}

export interface ReviewIssueSummary {
  issueId: number;
  // 이 패널 안 번호 (밑줄 번호와 같음)
  no: number;
  label: string;
  title: string;
  reason: string;
  detectType: DetectType;
  severity: IssueSeverity | null;
  // 섹션 제목
  location: string | null;
  // 걸린 요구사항들의 분야 (요구사항이 없으면 빈 목록)
  fields?: Field[];
  requestedToMe: boolean;
}

export interface ReviewResponse {
  marks: ReviewMark[];
  quoteMarks: ReviewQuoteMark[];
  missingNotes: ReviewMissingNote[];
  issues: ReviewIssueSummary[];
  progress: { open: number; resolved: number; total: number };
  // 분야 필터로 숨긴 이슈 수
  hiddenOtherField: number;
}

// DOC-02 새 버전 올리기. file(PDF) 또는 text 중 하나. 큰 버전 +1 (v2.1 → v3)
export interface VersionUploadRequest {
  projectId: number;
  file?: File;
  text?: string;
}

export type VersionUploadResponse = VersionFileResponse;

// 새 버전 확인 (DOC-11 ~ 13). SAME_EDITED: 같은 문장을 고친 것, NEW: 새로 생긴 문장
export type MatchChoice = 'SAME_EDITED' | 'NEW';
export type MatchType = 'SAME' | 'MODIFIED' | 'ADDED' | 'DELETED';

export interface VersionMatchItem {
  matchId: number;
  // 요구사항 번호 (옛 문장이 있으면 옛 번호)
  label: string;
  oldText: string | null;
  newText: string | null;
  matchType: MatchType;
  similarity: number | null;
  needsReview: boolean;
  // AI가 미리 고른 답 (확인 항목만)
  aiChoice: MatchChoice | null;
  // 고른 답 (고르기 전 null)
  finalChoice: MatchChoice | null;
}

export interface VersionMatchesResponse {
  // 앞 버전 · 새 버전 (예: v2.1 · v3)
  from: string | null;
  to: string;
  // 아직 고르지 않은 확인 항목 수
  remaining: number;
  items: VersionMatchItem[];
}

export interface MatchChoiceResponse {
  matchId: number;
  finalChoice: MatchChoice;
  remaining: number;
  // 다음 확인 항목 (없으면 null)
  nextMatchId: number | null;
}

// 남은 확인 항목에 AI 추천을 한 번에 적용
export interface MatchAcceptAiResponse {
  // 이번에 AI 추천으로 정한 항목 수
  applied: number;
  // 아직 고르지 않은 확인 항목 수 (적용 뒤 0)
  remaining: number;
}

export interface MatchCompleteResponse {
  // 재검사(REVERIFY) 작업
  jobId: number;
  kind: AiJobKind;
  // 새로 생긴 문장으로 정해 닫힌 이슈 수
  closedIssues: number;
  // 바뀐 요구사항으로 생긴 태스크 갱신안 (태스크 기능 전이라 지금은 늘 null)
  taskUpdateBatchId: number | null;
}

// DOC-14 버전 비교. kind와 관계없이 단계별 counts는 전체, all=true면 rows를 자르지 않음
export type CompareChangeType = 'MODIFIED' | 'ADDED' | 'DELETED';

export interface CompareParams {
  from: number;
  to: number;
}

export interface CompareRow {
  type: CompareChangeType;
  requirementId: number;
  label: string;
  section: string | null;
  oldText: string | null;
  newText: string | null;
  // 결정으로 바뀌었으면 그 이슈 번호 (예: I-04)
  decisionLabel: string | null;
}

export interface CompareStep {
  versionId: number;
  version: string;
  date: string;
  reason: DocumentSource;
  counts: { modified: number; added: number; deleted: number };
  rows: CompareRow[];
  more: number;
}

export interface CompareNewIssue {
  issueId: number;
  label: string;
  title: string;
  detectType: DetectType | null;
  severity: IssueSeverity;
  version: string;
}

export interface CompareResponse {
  from: { versionId: number; version: string };
  to: { versionId: number; version: string };
  steps: CompareStep[];
  newIssues: CompareNewIssue[];
}
