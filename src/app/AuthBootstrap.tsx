import { useEffect } from 'react';
import type { ReactNode } from 'react';

import { restoreSession } from '@/features/auth/restoreSession';
import { useAuthStore } from '@/store/authStore';

// 개발 모드(StrictMode)에서 effect가 두 번 돌아도 한 번만 부르도록 모듈에 둠
let bootstrapped = false;

// 앱을 열 때(새로고침 포함) Refresh 쿠키로 Access Token을 다시 받고 내 정보를 불러옴
// 로그인하지 않았으면 재발급이 실패하고 그대로 비로그인 상태로 시작 (로그인 화면으로 보내지 않음)
const AuthBootstrap = ({ children }: { children: ReactNode }) => {
  const isReady = useAuthStore((state) => state.isReady);

  useEffect(() => {
    if (bootstrapped) return;
    bootstrapped = true;
    const { accessToken, setReady } = useAuthStore.getState();
    if (accessToken) {
      setReady();
      return;
    }
    void restoreSession().finally(setReady);
  }, []);

  return isReady ? children : null;
};

export default AuthBootstrap;
