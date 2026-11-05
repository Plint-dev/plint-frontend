import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';

import useToast from '@/components/ui/useToast';
import { authApi } from '@/features/auth/api';
import { inviteTokenStorage } from '@/features/auth/session';
import { toApiError } from '@/lib/apiError';
import { refreshAccessToken } from '@/lib/axios';
import { useAuthStore } from '@/store/authStore';

export const authKeys = {
  all: ['auth'] as const,
  invite: (token: string) => [...authKeys.all, 'invite', token] as const,
};

export const useSignup = () => useMutation({ mutationFn: authApi.signup });

export const useSendEmailCode = () =>
  useMutation({ mutationFn: authApi.sendEmailCode });

export const useVerifyEmail = () =>
  useMutation({
    mutationFn: authApi.verifyEmail,
    onSuccess: ({ accessToken, user }) =>
      useAuthStore.getState().setSession(accessToken, user),
  });

export const useLogin = () =>
  useMutation({
    mutationFn: authApi.login,
    onSuccess: ({ accessToken, user }) =>
      useAuthStore.getState().setSession(accessToken, user),
  });

export const useGoogleAuthorize = () =>
  useMutation({ mutationFn: authApi.googleAuthorize });

export const useInvite = (token: string) =>
  useQuery({
    queryKey: authKeys.invite(token),
    queryFn: () => authApi.getInvite(token),
    enabled: Boolean(token),
    retry: false,
  });

export const useAcceptInvite = () =>
  useMutation({ mutationFn: authApi.acceptInvite });

export const useRemindInvite = () =>
  useMutation({ mutationFn: authApi.remindInvite });

// 401이면 지울 세션이 이미 없음 (쿠키 없음 · 만료) → 로그아웃된 것으로 봄
const ignoreUnauthorized = (error: unknown) => {
  if (toApiError(error).status !== 401) throw error;
};

// 로그아웃 · 계정 바꾸기: 서버에서 Refresh 쿠키를 지운 뒤에만 토큰 · 캐시를 지우고 로그인 화면으로
// 쿠키는 httpOnly라 서버 로그아웃이 실패하면 로그인 상태를 유지하고 다시 시도하게 함
// 계정 바꾸기는 받은 초대를 남겨 두고, 다른 계정으로 로그인하면 그 초대로 돌아감
export const useLogout = ({ keepInvite = false } = {}) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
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
    onSuccess: () => {
      useAuthStore.getState().clearAccessToken();
      if (!keepInvite) inviteTokenStorage.clear();
      queryClient.clear();
      navigate('/login', { replace: true });
    },
    onError: () =>
      showToast({
        type: 'error',
        message: '로그아웃하지 못했어요. 잠시 후 다시 시도해 주세요.',
      }),
  });
};
