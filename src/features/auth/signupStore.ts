import { create } from 'zustand';

// 가입 → 메일 인증까지 들고 가는 비밀번호 (AUTH-02에 같이 보냄)
// 브라우저 기록 · 저장소에 남지 않게 메모리에만 두고, 새로고침하면 인증 화면에서 다시 입력받음
interface SignupState {
  email: string | null;
  password: string | null;
  setCredentials: (email: string, password: string) => void;
  clear: () => void;
}

export const useSignupStore = create<SignupState>()((set) => ({
  email: null,
  password: null,
  setCredentials: (email, password) => set({ email, password }),
  clear: () => set({ email: null, password: null }),
}));
