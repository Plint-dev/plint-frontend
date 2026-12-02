import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { accountApi } from '@/features/account/api';
import { authKeys } from '@/features/auth/hooks';

import type { Me } from '@/features/auth/types';
import type { AccountResponse, HomeWidget } from '@/features/account/types';

export const accountKeys = {
  all: ['account'] as const,
  homeSettings: () => [...accountKeys.all, 'homeSettings'] as const,
  sessions: () => [...accountKeys.all, 'sessions'] as const,
};

// 이름 · 프로필 이미지가 바뀌면 내 정보(AUTH-09)에 바로 넣고, 팀원 목록 등은 다시 받음
const useApplyAccount = () => {
  const queryClient = useQueryClient();
  return (account: AccountResponse) => {
    queryClient.setQueryData<Me>(authKeys.me(), (prev) =>
      prev ? { ...prev, ...account } : prev,
    );
    void queryClient.invalidateQueries({ queryKey: authKeys.me() });
  };
};

// AUTH-13
export const useRename = () => {
  const applyAccount = useApplyAccount();
  return useMutation({
    mutationFn: accountApi.rename,
    onSuccess: applyAccount,
  });
};

// AUTH-14 올리기 · 삭제
export const useProfileImage = () => {
  const applyAccount = useApplyAccount();
  const upload = useMutation({
    mutationFn: accountApi.uploadProfileImage,
    onSuccess: applyAccount,
  });
  const remove = useMutation({
    mutationFn: accountApi.removeProfileImage,
    onSuccess: applyAccount,
  });
  return { upload, remove };
};

// AUTH-15
export const useHomeSettings = () =>
  useQuery({
    queryKey: accountKeys.homeSettings(),
    queryFn: accountApi.getHomeSettings,
  });

// AUTH-16
export const useSaveHomeSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (widgets: HomeWidget[]) => accountApi.saveHomeSettings(widgets),
    onSuccess: (settings) =>
      queryClient.setQueryData(accountKeys.homeSettings(), settings),
  });
};

// AUTH-17
export const useLoginSessions = () =>
  useQuery({
    queryKey: accountKeys.sessions(),
    queryFn: accountApi.getSessions,
  });

// AUTH-18 기기 하나 · 다른 기기 모두
export const useLogoutSessions = () => {
  const queryClient = useQueryClient();
  const refresh = () =>
    queryClient.invalidateQueries({ queryKey: accountKeys.sessions() });
  const logoutOne = useMutation({
    mutationFn: accountApi.logoutSession,
    onSettled: refresh,
  });
  const logoutOthers = useMutation({
    mutationFn: accountApi.logoutOtherSessions,
    onSettled: refresh,
  });
  return { logoutOne, logoutOthers };
};

// AUTH-22. 다른 기기가 로그아웃되므로 기기 목록을 다시 받음
export const useChangePassword = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: accountApi.changePassword,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: accountKeys.sessions() }),
  });
};

// AUTH-19. 성공하면 화면에서 로그아웃과 같은 정리(useLogout의 onSuccess)를 함
export const useDeleteAccount = () =>
  useMutation({ mutationFn: accountApi.deleteAccount });
