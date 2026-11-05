import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router';

import { loadMe, restoreSession } from '@/features/auth/restoreSession';
import { getPathAfterLogin, inviteTokenStorage } from '@/features/auth/session';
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
      const { accessToken, user } = useAuthStore.getState();
      if (!accessToken) {
        if (!(await restoreSession())) {
          navigate('/login?error=AUTH_401_OAUTH_FAILED', { replace: true });
          return;
        }
      } else if (!user) {
        await loadMe();
      }
      navigate(getPathAfterLogin(isNextStep(next) ? next : NEXT_STEP.HOME), {
        replace: true,
      });
    };
    void finish();
  }, [navigate, searchParams]);

  return null;
};

export default AuthCallbackPage;
