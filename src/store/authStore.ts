import { create } from 'zustand';

import type { UserSummary } from '@/features/auth/types';

// Access Token · 내 정보는 메모리에만 둔다. 새로고침하면 Refresh 쿠키로 다시 받음 (AUTH-07)
interface AuthState {
  accessToken: string | null;
  user: UserSummary | null;
  // 앱을 열 때 재발급 시도까지 끝났는지 (로그인 여부를 판단해도 되는지)
  isReady: boolean;
  setAccessToken: (token: string) => void;
  setSession: (token: string, user: UserSummary) => void;
  setUser: (user: UserSummary) => void;
  setReady: () => void;
  clearAccessToken: () => void;
}

export const useAuthStore = create<AuthState>()((set) => ({
  accessToken: null,
  user: null,
  isReady: false,
  setAccessToken: (accessToken) => set({ accessToken }),
  setSession: (accessToken, user) => set({ accessToken, user }),
  setUser: (user) => set({ user }),
  setReady: () => set({ isReady: true }),
  clearAccessToken: () => set({ accessToken: null, user: null }),
}));
