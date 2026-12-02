import { http } from '@/lib/axios';

import type {
  AccountResponse,
  HomeSettingsResponse,
  HomeWidget,
  LoginSession,
} from '@/features/account/types';

export const accountApi = {
  // AUTH-13 이름 변경
  rename: (name: string) => http.patch<AccountResponse>('/me', { name }),
  // AUTH-14 프로필 이미지 올리기 (PNG · JPG · WEBP 5MB 이하)
  uploadProfileImage: (file: File) => {
    const body = new FormData();
    body.append('file', file);
    return http.put<AccountResponse>('/me/profile-image', body);
  },
  // AUTH-14 프로필 이미지 삭제
  removeProfileImage: () => http.delete<AccountResponse>('/me/profile-image'),
  // AUTH-15 홈 칸 설정 조회
  getHomeSettings: () => http.get<HomeSettingsResponse>('/me/home-settings'),
  // AUTH-16 홈 칸 설정 저장 (서로 다른 3개, 칸 순서대로)
  saveHomeSettings: (widgets: HomeWidget[]) =>
    http.put<HomeSettingsResponse>('/me/home-settings', { widgets }),
  // AUTH-17 로그인한 기기 목록
  getSessions: () => http.get<LoginSession[]>('/auth/sessions'),
  // AUTH-18 기기 하나 로그아웃
  logoutSession: (sessionId: string) =>
    http.delete<null>(`/auth/sessions/${encodeURIComponent(sessionId)}`),
  // AUTH-18 지금 기기만 남기고 다른 기기 모두 로그아웃
  logoutOtherSessions: () =>
    http.delete<{ loggedOut: number }>('/auth/sessions', {
      params: { others: true },
    }),
  // AUTH-22 비밀번호 변경 (지금 기기만 남기고 다른 기기 로그아웃)
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    http.patch<{ loggedOut: number }>('/auth/password', body),
  // AUTH-19 계정 삭제 (대표 관리자인 팀이 있으면 409)
  deleteAccount: () => http.delete<null>('/me'),
};
