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
  // 팀 도메인 (예: company.com). 비우면 없음, 공용 메일 도메인은 안 됨
  emailDomain?: string;
}

export interface TeamCreateResponse {
  teamId: number;
  name: string;
  emailDomain: string | null;
  memberId: number;
  role: string;
  next: TeamCreateNext;
}

// TEAM-02 팀 정보
export interface TeamInfo {
  teamId: number;
  name: string;
  // 1시간 동안 열리는 링크, 없으면 null
  logoUrl: string | null;
  // 회사 색상 #rrggbb, 없으면 null (기본 색)
  brandColor: string | null;
  // 팀 도메인, 없으면 null. 있으면 그 도메인 메일만 초대 · 합류
  emailDomain: string | null;
  // 합류한(ACTIVE) 멤버 수
  memberCount: number;
}

// 서버 팀 이름 길이 제한 (TeamService.MAX_NAME_LENGTH)
export const TEAM_NAME_MAX_LENGTH = 50;

// TEAM-10 팀 이름 · 로고 · 도메인 · 회사 색상 변경. 보낸 칸만 바뀜
export interface TeamUpdateRequest {
  name?: string;
  // PNG · JPG · WEBP 5MB 이하
  logo?: File;
  removeLogo?: boolean;
  // 빈 값이면 기본 색
  brandColor?: string;
  // 빈 값이면 도메인을 비움 (서버가 메일 없이 만든 링크 초대를 취소)
  emailDomain?: string;
}

export interface TeamUpdateResponse {
  teamId: number;
  name: string;
  logoUrl: string | null;
  brandColor: string | null;
  emailDomain: string | null;
}

export interface ProjectSummary {
  projectId: number;
  name: string;
  // 예: v2, v2.1 (기획서가 없으면 null)
  latestVersion: string | null;
  // 숨긴 프로젝트 (숨긴 것까지 받을 때만 true가 있음)
  hidden: boolean;
}

export interface ProjectRenameResponse {
  projectId: number;
  name: string;
}

export interface ProjectHiddenResponse {
  projectId: number;
  hidden: boolean;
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

// OWNER 대표 관리자 · ADMIN 관리자 · PROPOSER 그 외 멤버 (화면에는 역할 이름을 쓰지 않음)
export type TeamRole = 'OWNER' | 'ADMIN' | 'PROPOSER';

// 대표 관리자가 멤버 줄에서 할 수 있는 일
export type MemberAction =
  'EDIT_JOBS' | 'GRANT_ADMIN' | 'REVOKE_ADMIN' | 'TRANSFER_OWNER' | 'REMOVE';

// TEAM-03 멤버 목록 한 줄. 대표 → 관리자 → 그 외 순
export interface TeamMember {
  memberId: number;
  userId: number;
  name: string;
  role: TeamRole;
  jobs: Job[];
  fields: Field[];
  // 대표 관리자에게만 옴 (아니면 null)
  actions: MemberAction[] | null;
  // 기획 · 개발 직무의 마지막 관리자라 해제 · 내보내기가 빠짐
  blocked: 'LAST_JOB_ADMIN' | null;
}

// TEAM-04 직무 · 분야 수정 (보낸 칸만 바뀜)
export interface MemberUpdateRequest {
  jobs?: Job[];
  fields?: Field[];
}

// TEAM-08 내보내기. 맡던 결정 전 이슈 · 진행 중 태스크의 담당자가 비워짐
export interface MemberRemoveResponse {
  memberId: number;
  unassignedIssues: number;
  unassignedTasks: number;
}

// SENT 초대 보냄 · EXPIRED 만료 (수락하면 바로 멤버라 초대 중 목록에 안 나옴)
export type TeamInviteStatus = 'SENT' | 'EXPIRED';

// TEAM-12 초대 중 한 줄
export interface TeamInvite {
  inviteId: number;
  // 링크만 만든 초대는 수락 전까지 null
  email: string | null;
  jobs: Job[];
  fields: Field[];
  status: TeamInviteStatus;
  // SENT일 때만
  daysLeft: number | null;
}

// TEAM-11 멤버 초대. 팀 도메인이 없으면 email 필수, 있으면 그 도메인 메일만
// email을 비우면(도메인 있는 팀만) 그 도메인 메일로 링크를 연 첫 한 사람이 수락할 수 있는 링크만 만듦
export interface TeamInviteCreateRequest {
  email?: string;
  jobs: Job[];
  fields: Field[];
  // email이 없으면 무시
  sendMail: boolean;
}

// TEAM-13 다시 보내기
export interface TeamInviteResendResponse {
  inviteId: number;
  status: TeamInviteStatus;
  expiresAt: string;
}

export interface TeamInviteCreateResponse {
  inviteId: number;
  inviteUrl: string;
  expiresAt: string;
}

// TEAM-17 · 18 팀 알림 설정
// 즉시: 바로 메일 · 요약: 요약 메일 받을 시간에 모아서 · 끄기
export type NotifyMode = 'INSTANT' | 'DIGEST' | 'OFF';

export type NotifyGroup =
  'DOCUMENT' | 'ISSUE' | 'TASK' | 'FEEDBACK' | 'TEAM' | 'RECRUIT';

export interface NotificationSettingItem {
  type: string;
  group: NotifyGroup;
  mode: NotifyMode;
  // true면 바꿀 수 없음 (내가 담당자인 이슈는 늘 즉시)
  locked: boolean;
}

export interface NotificationSettings {
  items: NotificationSettingItem[];
  // 'HH:mm' 1~3개
  digestTimes: string[];
  // 꺼져 있으면 start · end가 null
  dnd: { enabled: boolean; start: string | null; end: string | null };
}

// items는 바꿀 종류만, digestTimes · dnd는 안 보내면 그대로
export interface NotificationSettingsRequest {
  items?: { type: string; mode: NotifyMode }[];
  digestTimes?: string[];
  dnd?: { enabled: boolean; start?: string; end?: string };
}

export const MAX_DIGEST_TIMES = 3;
