import type { Field, Job } from '@/types/code';

// 백엔드 team · project DTO와 같은 필드 이름

// 가입 후 선택 화면에서 고른 다음 화면
export type TeamCreateNext = 'UPLOAD_DOCUMENT' | 'WRITE_JOB_POST';

export interface TeamCreateRequest {
  // 비우면 "이름의 팀"
  name?: string;
  // 비우면 PLANNER
  jobs?: Job[];
  next?: TeamCreateNext;
}

export interface TeamCreateResponse {
  teamId: number;
  name: string;
  memberId: number;
  role: string;
  next: TeamCreateNext;
}

// TEAM-02 팀 정보
export interface TeamInfo {
  teamId: number;
  name: string;
  logoUrl: string | null;
  // 승인된(ACTIVE) 멤버 수
  memberCount: number;
}

// 서버 팀 이름 길이 제한 (TeamService.MAX_NAME_LENGTH)
export const TEAM_NAME_MAX_LENGTH = 50;

// TEAM-10 팀 이름 · 로고 변경. 보낸 칸만 바뀜 (로고 파일 업로드는 서버 파일 저장소 준비 후)
export interface TeamUpdateRequest {
  name?: string;
  removeLogo?: boolean;
}

export interface TeamUpdateResponse {
  teamId: number;
  name: string;
  logoUrl: string | null;
}

export interface ProjectSummary {
  projectId: number;
  name: string;
  // 예: v2, v2.1 (기획서가 없으면 null)
  latestVersion: string | null;
}

export type HomeHeadlineKind =
  | 'DEADLINE_TODAY'
  | 'NEW_OPINIONS'
  | 'UNDECIDED'
  | 'OPINION_REQUESTED'
  | 'PLAN_CHANGED'
  | 'NONE';

export type OnboardingStep = 'DOCUMENT' | 'INVITE' | 'TEAM_NAME';

export interface HomeIssueToDecide {
  issueId: number;
  label: string;
  title: string;
  issueType: string;
  detectType: string | null;
  severity: string | null;
  deadline: string | null;
  // AI 참고 선택지 수 (아직 안 만들었으면 0)
  options: number;
  answeredOpinions: number;
  // 0이면 의견을 요청하지 않음
  requestedOpinions: number;
  // 걸린 요구사항의 시작 못 한 태스크 수
  blockedTasks: number;
}

export interface HomeOpinionRequest {
  opinionId: number;
  issueId: number;
  label: string;
  title: string;
  requester: string;
  deadline: string | null;
  answered: boolean;
}

// TEAM-20 홈. 역할 · 직무에 해당하지 않는 칸은 null
export interface HomeResponse {
  headline: { kind: HomeHeadlineKind; count: number };
  // 대표 관리자의 시작하기. 셋 다 하면 show false
  onboarding: { show: boolean; done: OnboardingStep[]; total: number };
  // 관리자 기획만
  versionCheck: {
    remaining: number;
    from: string | null;
    to: string | null;
  } | null;
  // 관리자만. 결정 기한이 가까운 순 3개
  issuesToDecide: HomeIssueToDecide[] | null;
  myOpinionRequests: HomeOpinionRequest[];
  // 개발 직무만 (태스크 API 전이라 지금은 빈 목록)
  myTasks: unknown[] | null;
  changeNotice: { notificationId: number; label: string; text: string } | null;
  // 모집 중인 공고가 없으면 null
  recruiting: {
    openPosts: number;
    newApplicants: number;
    interviewsToday: number;
  } | null;
}

// TEAM-03 멤버 목록 한 줄 (대표 관리자에게만 오는 actions · blocked는 멤버 관리 #37에서)
export interface TeamMember {
  memberId: number;
  userId: number;
  name: string;
  // OWNER 대표 관리자 · ADMIN 관리자 · PROPOSER 그 외 멤버
  role: 'OWNER' | 'ADMIN' | 'PROPOSER';
  jobs: Job[];
  fields: Field[];
}
