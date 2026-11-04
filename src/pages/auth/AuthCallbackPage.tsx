import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

import { authApi } from '@/features/auth/api';
import { getPathAfterLogin, inviteTokenStorage } from '@/features/auth/session';
import { refreshAccessToken } from '@/lib/axios';
import { useAuthStore } from '@/store/authStore';
import { NEXT_STEP } from '@/types/code';

import type { NextStep } from '@/types/code';

const isNextStep = (value: string | null): value is NextStep =>
  Object.values<string>(NEXT_STEP).includes(value ?? '');

// Google 로그인이 끝나면 서버가 /auth/callback?next=…(&inviteToken=…)으로 보냄
// Refresh 쿠키는 이미 있어서 Access Token을 받은(AUTH-07) 뒤 next대로 이동
const AuthCallbackPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const next = searchParams.get('next');
    const inviteToken = searchParams.get('inviteToken');
    if (inviteToken) inviteTokenStorage.set(inviteToken);

    const finish = async () => {
      const { accessToken, user, setUser } = useAuthStore.getState();
      if (!accessToken) await refreshAccessToken();
      if (!user) {
        const me = await authApi.getMe();
        setUser({ id: me.id, name: me.name, email: me.email });
      }
      navigate(getPathAfterLogin(isNextStep(next) ? next : NEXT_STEP.HOME), {
        replace: true,
      });
    };
    finish().catch(() =>
      navigate('/login?error=AUTH_401_OAUTH_FAILED', { replace: true }),
    );
  }, [navigate, searchParams]);

  return null;
};

export default AuthCallbackPage;
