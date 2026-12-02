import type { Field, Job, Menu, NextStep } from '@/types/code';

// 백엔드 auth · invite DTO와 같은 필드 이름

export type EmailCodePurpose = 'SIGNUP' | 'ADD_PASSWORD';

export interface UserSummary {
  id: number;
  name: string;
  email: string;
}

export interface SignupRequest {
  name: string;
  email: string;
  password: string;
}

export interface SignupResponse {
  userId: number;
  emailVerified: boolean;
  next: NextStep;
}

export interface EmailCodeSendRequest {
  email: string;
  purpose: EmailCodePurpose;
}

export interface EmailCodeSendResponse {
  expiresInSec: number;
}

// AUTH-20 · 21 비밀번호 재설정. 가입 여부와 관계없이 코드 요청 응답은 같음
export interface PasswordResetCodeRequest {
  email: string;
}

export interface PasswordResetRequest {
  email: string;
  code: string;
  newPassword: string;
}

export interface EmailVerifyRequest {
  email: string;
  code: string;
  // SIGNUP: 가입할 때 입력한 비밀번호 · ADD_PASSWORD: 새로 쓸 비밀번호
  password: string;
  purpose: EmailCodePurpose;
}

export interface EmailVerifyResponse {
  accessToken: string;
  user: UserSummary;
  next: NextStep;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  user: UserSummary;
  next: NextStep;
  teamId: number | null;
  projectId: number | null;
}

export interface GoogleAuthorizeParams {
  // 로그인이 끝나고 돌아올 프론트 경로 (`/`로 시작)
  redirect: string;
  inviteToken?: string;
}

export interface GoogleAuthorizeResponse {
  authorizeUrl: string;
}

export interface InviteInfo {
  teamName: string;
  teamLogoUrl: string | null;
  invitedBy: string;
  // 링크만 만든 초대면 null
  email: string | null;
  // 팀 도메인 (없으면 null). 있으면 이 도메인 메일 계정만 합류할 수 있음
  teamEmailDomain: string | null;
  jobs: Job[];
  fields: string[];
  expiresAt: string;
  // 이 이메일로 가입한 계정이 있으면 로그인, 없으면 가입 화면으로
  accountExists: boolean;
}

export type TeamMemberStatus = 'ACTIVE' | 'REMOVED';

// AUTH-09 내 정보의 팀 하나
export interface MeTeam {
  teamId: number;
  teamName: string;
  memberId: number;
  status: TeamMemberStatus;
  isAdmin: boolean;
  isOwner: boolean;
  jobs: Job[];
  fields: Field[];
  // 직무로 계산한 보이는 메뉴
  menus: Menu[];
  // 시작하기 · 팀 이름을 한 번이라도 정했는지 (기본 이름으로 되돌려도 true, TC-5)
  isTeamNamed: boolean;
  // 시작하기 · 팀원을 초대한 적이 있는지
  hasInvited: boolean;
}

export type LoginMethod = 'PASSWORD' | 'GOOGLE';

// AUTH-09 내 정보
export interface Me {
  id: number;
  name: string;
  email: string;
  // 1시간 동안 열리는 프로필 이미지 링크 (없으면 null → 글자 아바타)
  profileImageUrl: string | null;
  loginMethods: LoginMethod[];
  teams: MeTeam[];
  unreadNotifications: number;
  // Plint 운영자 (서버 설정 PLINT_OPERATOR_EMAILS). true면 운영 콘솔(/admin)을 볼 수 있음
  operator: boolean;
}

export interface InviteAcceptResponse {
  teamId: number;
  memberStatus: TeamMemberStatus;
}
