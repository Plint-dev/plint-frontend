import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { useNavigate } from 'react-router';

import useToast from '@/components/ui/useToast';
import { authApi } from '@/features/auth/api';
import { inviteTokenStorage } from '@/features/auth/session';
import { isApiError, toApiError } from '@/lib/apiError';
import { refreshAccessToken } from '@/lib/axios';
import { useAnalysisStore } from '@/store/analysisStore';
import { useRuleRecheckStore } from '@/store/ruleRecheckStore';
import { useAuthStore } from '@/store/authStore';
import { useTeamStore } from '@/store/teamStore';

import type { QueryClient } from '@tanstack/react-query';

export const authKeys = {
  all: ['auth'] as const,
  invite: (token: string) => [...authKeys.all, 'invite', token] as const,
  me: () => [...authKeys.all, 'me'] as const,
};

// AUTH-09 내 정보. 직무 · 관리자 · 대표가 바뀌면 이 키를 invalidate해서 메뉴를 다시 계산 (#37 멤버 관리)
// 다른 사람이 내 역할을 바꾼 경우도 있어서 창으로 돌아오면 다시 불러옴
export const meQuery = queryOptions({
  queryKey: authKeys.me(),
  queryFn: authApi.getMe,
  refetchOnWindowFocus: true,
});

export const useMe = () => {
  const isLoggedIn = useAuthStore((state) => Boolean(state.accessToken));
  return useQuery({ ...meQuery, enabled: isLoggedIn });
};

export const useSignup = () => useMutation({ mutationFn: authApi.signup });

export const useSendEmailCode = () =>
  useMutation({ mutationFn: authApi.sendEmailCode });

export const useSendPasswordResetCode = () =>
  useMutation({ mutationFn: authApi.sendPasswordResetCode });

export const useResetPassword = () =>
  useMutation({ mutationFn: authApi.resetPassword });

// 로그인 · 메일 인증으로 세션을 바꿀 때 이전 계정의 서버 데이터(내 정보 · 메뉴 등)와 고른 팀을 지움
// 로그아웃 없이 다른 계정으로 로그인해도 새 계정의 /me로 판단하게
const resetAccountState = (queryClient: QueryClient) => {
  queryClient.removeQueries();
  useTeamStore.getState().clearCurrentTeam();
  useAnalysisStore.getState().clearAll();
  useRuleRecheckStore.getState().clear();
};

export const useVerifyEmail = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authApi.verifyEmail,
    onSuccess: ({ accessToken, user }) => {
      resetAccountState(queryClient);
      useAuthStore.getState().setSession(accessToken, user);
    },
  });
};

// 로그인 응답의 teamId(서버가 고른 팀)로 상단 바 팀을 맞춤
export const useLogin = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authApi.login,
    onSuccess: ({ accessToken, user, teamId }) => {
      resetAccountState(queryClient);
      useAuthStore.getState().setSession(accessToken, user);
      if (teamId !== null) useTeamStore.getState().setCurrentTeamId(teamId);
    },
  });
};

export const useGoogleAuthorize = () =>
  useMutation({ mutationFn: authApi.googleAuthorize });

export const useInvite = (token: string) =>
  useQuery({
    queryKey: authKeys.invite(token),
    queryFn: () => authApi.getInvite(token),
    enabled: Boolean(token),
  });

// 수락한 팀을 고르고, 수락 전 내 정보(/me)는 버림 (예전 정보로 가입 후 선택으로 보내지 않게)
// 다음 화면이 /me를 새로 받고, 실패하면 그 화면의 다시 시도로 /me만 다시 부름 (초대 수락은 다시 보내지 않음)
export const useAcceptInvite = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: authApi.acceptInvite,
    // 수락하면 바로 합류(ACTIVE)
    onSuccess: ({ teamId }) => {
      useTeamStore.getState().setCurrentTeamId(teamId);
      void queryClient.resetQueries({ queryKey: authKeys.me() });
    },
    // 이미 멤버여도 홈으로 가므로 내 정보를 새로 받음
    onError: (error) => {
      if (isApiError(error, 'TEAM_409_ALREADY_MEMBER')) {
        void queryClient.resetQueries({ queryKey: authKeys.me() });
      }
    },
  });
};

// 401이면 지울 세션이 이미 없음 (쿠키 없음 · 만료) → 로그아웃된 것으로 봄
const ignoreUnauthorized = (error: unknown) => {
  if (toApiError(error).status !== 401) throw error;
};

// 이 브라우저의 로그인 상태(토큰 · 캐시 · 고른 팀)를 지우고 이동. 로그아웃 · 계정 삭제 뒤
export const useClearSession = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  return ({ keepInvite = false, to = '/login' } = {}) => {
    useAuthStore.getState().clearAccessToken();
    if (!keepInvite) inviteTokenStorage.clear();
    queryClient.clear();
    // Google 로그인은 로그인 훅을 거치지 않아서, 다음 계정이 이전 팀으로 열리지 않게 여기서 비움
    useTeamStore.getState().clearCurrentTeam();
    useAnalysisStore.getState().clearAll();
    useRuleRecheckStore.getState().clear();
    navigate(to, { replace: true });
  };
};

// 로그아웃 · 계정 바꾸기: 서버에서 Refresh 쿠키를 지운 뒤에만 토큰 · 캐시를 지우고 로그인 화면으로
// 쿠키는 httpOnly라 서버 로그아웃이 실패하면 로그인 상태를 유지하고 다시 시도하게 함
// 계정 바꾸기는 받은 초대를 남겨 두고, 다른 계정으로 로그인하면 그 초대로 돌아감
export const useLogout = ({ keepInvite = false } = {}) => {
  const clearSession = useClearSession();
  const { showToast } = useToast();

  return useMutation({
    mutationFn: async () => {
      // 로그아웃 API는 Access Token이 필요해서, 없으면 재발급부터
      if (!useAuthStore.getState().accessToken) {
        try {
          await refreshAccessToken();
        } catch (error) {
          ignoreUnauthorized(error);
          return;
        }
      }
      await authApi.logout().catch(ignoreUnauthorized);
    },
    onSuccess: () => clearSession({ keepInvite }),
    onError: () =>
      showToast({
        type: 'error',
        message: '로그아웃하지 못했어요. 잠시 후 다시 시도해 주세요.',
      }),
  });
};
