import { http } from '@/lib/axios';

import type {
  EmailCodeSendRequest,
  EmailCodeSendResponse,
  EmailVerifyRequest,
  EmailVerifyResponse,
  GoogleAuthorizeParams,
  GoogleAuthorizeResponse,
  InviteAcceptResponse,
  InviteInfo,
  LoginRequest,
  LoginResponse,
  Me,
  PasswordResetCodeRequest,
  PasswordResetRequest,
  SignupRequest,
  SignupResponse,
} from '@/features/auth/types';

const invitePath = (token: string) => `/invites/${encodeURIComponent(token)}`;

export const authApi = {
  // AUTH-01 이메일 인증 코드 보내기 (1분에 한 번)
  sendEmailCode: (body: EmailCodeSendRequest) =>
    http.post<EmailCodeSendResponse>('/auth/email/code', body),
  // AUTH-02 이메일 인증 코드 확인 (성공하면 로그인과 같음, Refresh는 쿠키)
  verifyEmail: (body: EmailVerifyRequest) =>
    http.post<EmailVerifyResponse>('/auth/email/verify', body),
  // AUTH-20 비밀번호 재설정 코드 보내기 (가입하지 않은 이메일도 같은 응답, 1분에 한 번)
  sendPasswordResetCode: (body: PasswordResetCodeRequest) =>
    http.post<EmailCodeSendResponse>('/auth/password/reset/code', body),
  // AUTH-21 비밀번호 재설정 (성공하면 모든 기기 로그아웃, 로그인은 다시)
  resetPassword: (body: PasswordResetRequest) =>
    http.post<void>('/auth/password/reset', body),
  // AUTH-03 이메일 회원가입
  signup: (body: SignupRequest) =>
    http.post<SignupResponse>('/auth/signup', body),
  // AUTH-04 이메일 로그인
  login: (body: LoginRequest) => http.post<LoginResponse>('/auth/login', body),
  // AUTH-05 Google 로그인 주소 받기 (state 쿠키가 내려가서 쿠키를 같이 보내야 함)
  googleAuthorize: (params: GoogleAuthorizeParams) =>
    http.get<GoogleAuthorizeResponse>('/auth/oauth2/google/authorize', {
      params,
    }),
  // AUTH-08 로그아웃
  logout: () => http.post<null>('/auth/logout'),
  // AUTH-09 내 정보 조회
  getMe: () => http.get<Me>('/me'),
  // AUTH-10 초대 링크 정보 조회 (로그인 없이)
  getInvite: (token: string) => http.get<InviteInfo>(invitePath(token)),
  // AUTH-11 초대 수락
  acceptInvite: (token: string) =>
    http.post<InviteAcceptResponse>(`${invitePath(token)}/accept`),
};
