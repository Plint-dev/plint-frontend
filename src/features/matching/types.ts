import type { Job } from '@/types/code';

// 백엔드 matching DTO와 같은 필드 이름. 날짜는 'YYYY-MM-DD', 시각은 오프셋 포함

export type WorkType = 'ONLINE' | 'OFFLINE' | 'BOTH';

export type PostStatus = 'DRAFT' | 'OPEN' | 'CLOSED';

// 지원 단계. DRAFT는 지원자 본인에게만 (임시 저장)
export type ApplicationStatus =
  'DRAFT' | 'APPLIED' | 'DOC_PASSED' | 'INTERVIEW' | 'ACCEPTED' | 'REJECTED';

// 팀이 보는 지원자 단계 (지원자 목록 탭)
export type ApplicantStage = Exclude<ApplicationStatus, 'DRAFT'>;

export type InterviewMode = 'ONLINE' | 'OFFLINE';

export type InterviewSlotStatus = 'OPEN' | 'SELECTED' | 'EXPIRED';

export interface RoleCount {
  role: Job;
  headcount: number;
}

// 지원할 때 postRoleId로 고름
export interface PostRole extends RoleCount {
  postRoleId: number;
}

// 프로젝트 기간 'YYYY-MM'. null = 미정 (시작 · 끝 따로, 둘 다 미정도 됨)
export interface Period {
  start: string | null;
  end: string | null;
}

// MAT-01 · 05 공고 작성 · 수정. 임시 저장은 빈 칸 허용
export interface JobPostRequest {
  // 공고 제목 (60자). 올릴 때 필수, 임시 저장은 비워도 됨
  title?: string;
  roles?: RoleCount[];
  intro?: string;
  // 'YYYY-MM', null = 미정. 수정에서 미정으로 바꿀 수 있게 늘 둘 다 보냄
  periodStart?: string | null;
  periodEnd?: string | null;
  workType?: WorkType;
  skills?: string[];
  // 최대 3개
  questions?: string[];
  hasInterview?: boolean;
  deadline?: string;
}

export interface JobPostCreateRequest extends JobPostRequest {
  // false = 임시 저장, true = 바로 올리기
  publish: boolean;
}

export interface JobPostUpdateRequest extends JobPostRequest {
  // OPEN = 임시 저장한 공고 올리기, CLOSED = 마감
  status?: 'OPEN' | 'CLOSED';
}

export interface JobPostStatusResponse {
  postId: number;
  status: PostStatus;
}

// 모집 공고 신고
export interface JobPostReportRequest {
  reason: string | null;
}

export interface JobPostReportResponse {
  reportId: number;
}

// 운영 콘솔 · 모집 공고 신고 한 건 (최신순)
export interface AdminJobPostReport {
  reportId: number;
  postId: number;
  // 제목 없이 올린 예전 공고는 null
  postTitle: string | null;
  teamName: string;
  postStatus: PostStatus;
  // 이 공고가 받은 신고 수
  reportCount: number;
  reason: string | null;
  reporterEmail: string;
  createdAt: string;
}

export interface AdminJobPostReportListResponse {
  items: AdminJobPostReport[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

// MAT-02 우리 팀 공고 (임시 저장 포함, 최근 순)
export interface TeamJobPost {
  postId: number;
  // 제목 없이 임시 저장했거나 제목이 생기기 전 공고면 null
  title: string | null;
  roles: RoleCount[];
  status: PostStatus;
  deadline: string | null;
  // 단계별 지원자 수
  applicationCounts: Record<ApplicantStage, number>;
}

export type JobPostSort = 'latest' | 'oldest' | 'views' | 'deadline' | 'match';

// MAT-03. q = 제목 · 팀 이름 검색. roles · skills · workTypes는 여러 개 가능, 비우면 거르지 않음
export interface JobPostListParams {
  q?: string;
  roles?: Job[];
  skills?: string[];
  workTypes?: WorkType[];
  sort?: JobPostSort;
  page: number;
  size: number;
}

export interface JobPostListItem {
  postId: number;
  title: string | null;
  teamName: string;
  roles: PostRole[];
  workType: WorkType | null;
  period: Period | null;
  skills: string[];
  // 역할 · 기술 · 진행 방식 중 내 프로필과 맞는 수
  match: { matched: number; total: number };
  deadline: string | null;
  applied: boolean;
  // 올린 시각 (ISO). 서버가 넣기 전이면 없음
  createdAt?: string;
  // 조회 수
  viewCount?: number;
}

export interface JobPostListResponse {
  items: JobPostListItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

// MAT-04
export interface JobPostDetail {
  postId: number;
  title: string | null;
  teamName: string;
  intro: string | null;
  roles: PostRole[];
  workType: WorkType | null;
  period: Period | null;
  skills: string[];
  questions: string[];
  hasInterview: boolean;
  deadline: string | null;
  status: PostStatus;
  // 조건별로 내 프로필과 맞는지
  matchDetail: {
    role: boolean;
    skills: boolean;
    workType: boolean;
  };
  applied: boolean;
  // 내가 속한 팀의 공고 (신고 버튼을 숨김)
  isMyTeamPost: boolean;
}

// MAT-07 · 08 팀 찾기 프로필
export interface Profile {
  // 역할이 하나 이상 있으면 만든 것
  exists: boolean;
  name: string;
  email: string;
  roles: Job[];
  skills: string[];
  workType: WorkType | null;
  portfolioUrl: string | null;
  githubUrl: string | null;
  githubLogin: string | null;
  // GitHub 계정을 인증했는지
  githubConnected: boolean;
}

export interface ProfileRequest {
  roles: Job[];
  skills: string[];
  workType?: WorkType;
  portfolioUrl?: string;
  // GitHub을 연결했으면 무시
  githubUrl?: string;
}

// MAT-21 ~ 25 지원용 프로필 여러 개 (공고에 지원할 때 하나를 골라 보냄)
export interface ApplicantProfile {
  profileId: number;
  // 목록에서 구분할 이름 (예: "백엔드용")
  title: string;
  isDefault: boolean;
  roles: Job[];
  skills: string[];
  workType: WorkType | null;
  portfolioUrl: string | null;
  // GitHub을 연결했으면 연결한 계정 주소
  githubUrl: string | null;
  updatedAt: string;
}

// MAT-22 · 23 (통째로 바꿈). 칸 규칙은 MAT-08과 같고 title(50자) 필수
export interface ApplicantProfileRequest extends ProfileRequest {
  title: string;
}

// MAT-11 지원하기. 같은 역할 임시 저장이 있으면 그 지원서를 고침
export interface ApplicationRequest {
  postRoleId: number;
  // index는 1부터
  answers: { index: number; answer: string }[];
  // 제출할 때 필수
  consent: boolean;
  // false = 임시 저장, true = 지원하기
  submit: boolean;
}

export interface ApplicationStatusResponse {
  applicationId: number;
  status: 'DRAFT' | 'APPLIED';
}

// MAT-13 내 지원 현황 (최근 순)
export interface MyApplication {
  applicationId: number;
  postId: number;
  // 공고 제목 (없으면 null)
  title: string | null;
  teamName: string;
  role: Job;
  status: ApplicationStatus;
  // 지금 해야 할 일 (없으면 null)
  action: {
    kind: 'PICK_INTERVIEW' | 'JOIN_TEAM';
    // 면접 시간을 고를 수 있는 마지막 날 (PICK_INTERVIEW)
    until?: string;
    // 팀 초대 토큰 (JOIN_TEAM)
    inviteToken?: string;
  } | null;
}

export interface InterviewSlot {
  slotId: number;
  startAt: string;
  durationMin: number;
  mode: InterviewMode;
  location: string | null;
  status: InterviewSlotStatus;
}

// MAT-14 지원자 목록 (먼저 낸 순)
export interface Applicant {
  applicationId: number;
  name: string;
  role: Job;
  skills: string[];
  appliedAt: string;
  // 확정된 면접 시간 (없으면 null)
  interview: InterviewSlot | null;
}

export interface ApplicantListResponse {
  // 단계 탭별 숫자
  counts: Record<ApplicantStage, number>;
  items: Applicant[];
}

// MAT-15 지원서 상세. email은 대표 관리자 · 본인에게만, notes는 팀에게만
export interface ApplicationDetail {
  applicationId: number;
  postId: number;
  status: ApplicationStatus;
  role: Job;
  profile: {
    name: string;
    email: string | null;
    roles: Job[];
    skills: string[];
    workType: WorkType | null;
    portfolioUrl: string | null;
    githubUrl: string | null;
  };
  answers: { index: number; question: string; answer: string }[];
  notes: { noteId: number; author: string; body: string; createdAt: string }[];
  interviewSlots: InterviewSlot[];
  // 제출 시각 (임시 저장이면 null)
  appliedAt: string | null;
}

// MAT-16. 메일만 실패하면 단계는 바뀐 채 mailSent false
export interface StageResponse {
  applicationId: number;
  status: ApplicantStage;
  // ACCEPTED일 때 생긴 팀 초대
  inviteId: number | null;
  mailSent: boolean;
}

// MAT-18 면접 시간 열기
export interface InterviewSlotRequest {
  // 헤더에서 고른 프로젝트 (지원자가 고르면 이 프로젝트에 면접 일정)
  projectId?: number;
  // 시작 시각 1개 이상
  slots: string[];
  durationMin: 30 | 45 | 60;
  mode: InterviewMode;
  location: string;
}

export interface InterviewSlotCreateResponse {
  slotIds: number[];
  // 프로젝트 팀 일정과 겹치는 시간 (slotIndex는 보낸 slots 순서, 0부터)
  warnings: { slotIndex: number; conflict: string }[];
}

// MAT-19 (지원자 본인만)
export interface InterviewSlotListResponse {
  slots: InterviewSlot[];
  selectedSlotId: number | null;
}

export interface InterviewSelectResponse {
  slotId: number;
  status: 'SELECTED';
  eventId: number | null;
}

export const MAX_QUESTIONS = 3;

// 운영 콘솔 신고 정렬: 최신순 · 그 공고의 신고 수가 많은 순
export type AdminReportSort = 'LATEST' | 'MOST_REPORTED';
