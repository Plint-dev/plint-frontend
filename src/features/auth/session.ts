import { NEXT_STEP } from '@/types/code';

import type { NextStep } from '@/types/code';

// 가입 · 로그인 · 메일 인증 뒤 이동할 화면
const NEXT_PATH: Record<NextStep, string> = {
  [NEXT_STEP.VERIFY_EMAIL]: '/signup/verify',
  [NEXT_STEP.HOME]: '/',
  [NEXT_STEP.PENDING_APPROVAL]: '/invite-pending',
  [NEXT_STEP.WAITING_INVITE]: '/invite-waiting',
  [NEXT_STEP.ONBOARDING]: '/onboarding',
};

export const getNextPath = (next: NextStep) => NEXT_PATH[next] ?? '/';

// 초대 링크로 들어온 사람의 초대 토큰. 로그인 · 메일 인증이 끝나면 수락(AUTH-11)에 씀
// 탭을 닫으면 사라지도록 sessionStorage에 둠
const INVITE_TOKEN_KEY = 'plint.inviteToken';

export const inviteTokenStorage = {
  get: () => {
    try {
      return sessionStorage.getItem(INVITE_TOKEN_KEY);
    } catch {
      return null;
    }
  },
  set: (token: string) => {
    try {
      sessionStorage.setItem(INVITE_TOKEN_KEY, token);
    } catch {
      // 저장이 막혀 있으면 이번 화면에서만 씀
    }
  },
  clear: () => {
    try {
      sessionStorage.removeItem(INVITE_TOKEN_KEY);
    } catch {
      // 지울 것이 없음
    }
  },
};

// 로그인 · 인증을 마친 뒤 갈 곳: 수락할 초대가 있으면 초대 화면, 아니면 서버가 알려준 화면
// 이미 수락하고 승인을 기다리는 중이면 초대 토큰이 남아 있어도 승인 대기 화면으로
export const getPathAfterLogin = (next: NextStep) => {
  const inviteToken = inviteTokenStorage.get();
  if (inviteToken && next !== NEXT_STEP.PENDING_APPROVAL) {
    return `/invite/${encodeURIComponent(inviteToken)}`;
  }
  return getNextPath(next);
};
