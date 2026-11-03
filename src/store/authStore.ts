import { create } from 'zustand';

// Access Token은 메모리에만 둔다. 새로고침하면 Refresh 쿠키로 다시 받음 (AUTH-07)
interface AuthState {
  accessToken: string | null;
  setAccessToken: (token: string) => void;
  clearAccessToken: () => void;
}

export const useAuthStore = create<AuthState>()((set) => ({
  accessToken: null,
  setAccessToken: (accessToken) => set({ accessToken }),
  clearAccessToken: () => set({ accessToken: null }),
}));
