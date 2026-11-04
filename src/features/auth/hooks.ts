import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';

import { authApi } from '@/features/auth/api';
import { inviteTokenStorage } from '@/features/auth/session';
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

// 로그아웃 · 계정 바꾸기: 서버에 알리고(실패해도) 토큰 · 캐시를 지운 뒤 로그인 화면으로
// 계정 바꾸기는 받은 초대를 남겨 두고, 다른 계정으로 로그인하면 그 초대로 돌아감
export const useLogout = ({ keepInvite = false } = {}) => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  return useMutation({
    mutationFn: async () => {
      if (!useAuthStore.getState().accessToken) return;
      await authApi.logout().catch(() => undefined);
    },
    onSettled: () => {
      useAuthStore.getState().clearAccessToken();
      if (!keepInvite) inviteTokenStorage.clear();
      queryClient.clear();
      navigate('/login', { replace: true });
    },
  });
};
