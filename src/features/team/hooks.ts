import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { meQuery } from '@/features/auth/hooks';
import { useMember } from '@/features/auth/member';
import { teamApi } from '@/features/team/api';
import type {
  MemberUpdateRequest,
  TeamInfo,
  TeamInviteCreateRequest,
  TeamUpdateRequest,
} from '@/features/team/types';
import { useTeamStore } from '@/store/teamStore';

export const teamKeys = {
  all: ['team'] as const,
  projects: (teamId: number) => [...teamKeys.all, 'projects', teamId] as const,
  homes: () => [...teamKeys.all, 'home'] as const,
  home: (projectId: number) => [...teamKeys.homes(), projectId] as const,
  members: (teamId: number) => [...teamKeys.all, 'members', teamId] as const,
  detail: (teamId: number) => [...teamKeys.all, 'detail', teamId] as const,
  invites: (teamId: number) => [...teamKeys.all, 'invites', teamId] as const,
};

// TEAM-02
export const useTeam = (teamId: number) =>
  useQuery({
    queryKey: teamKeys.detail(teamId),
    queryFn: () => teamApi.getTeam(teamId),
  });

// TEAM-10. 팀 이름은 내 정보(상단 바 팀 목록) · 홈(시작하기)에도 나와서 함께 바꿈
export const useUpdateTeam = (teamId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: TeamUpdateRequest) => teamApi.updateTeam(teamId, body),
    // 바뀐 값은 응답으로 바로 반영하고, 홈은 기다리지 않고 다시 받음
    onSuccess: (updated) => {
      queryClient.setQueryData<TeamInfo>(teamKeys.detail(teamId), (prev) =>
        prev ? { ...prev, name: updated.name, logoUrl: updated.logoUrl } : prev,
      );
      queryClient.setQueryData(meQuery.queryKey, (prev) =>
        prev
          ? {
              ...prev,
              teams: prev.teams.map((item) =>
                item.teamId === teamId
                  ? { ...item, teamName: updated.name }
                  : item,
              ),
            }
          : prev,
      );
      void queryClient.invalidateQueries({
        queryKey: teamKeys.homes(),
      });
    },
  });
};

// TEAM-03 (이슈 담당자 고르기 등)
export const useTeamMembers = (teamId: number, isEnabled = true) =>
  useQuery({
    queryKey: teamKeys.members(teamId),
    queryFn: () => teamApi.getMembers(teamId),
    enabled: isEnabled,
  });

// TEAM-12 (대표 관리자만)
export const useTeamInvites = (teamId: number, isEnabled = true) =>
  useQuery({
    queryKey: teamKeys.invites(teamId),
    queryFn: () => teamApi.getInvites(teamId),
    enabled: isEnabled,
  });

// 멤버 · 초대를 바꾼 뒤(실패해도: 이미 처리된 줄일 수 있음) 목록을 다시 받음. 결과 알림이 늦지 않게 기다리지 않음
// 내 역할 · 직무가 바뀌면 메뉴도 다시 계산해야 해서 내 정보까지
// 위임 직후에는 화면이 아직 대표 기준이라 초대 중 목록을 부르면 403이 나서, 오래된 값으로 표시만 해 둠
const useRefreshMembers = (teamId: number) => {
  const queryClient = useQueryClient();
  return ({ withMe = false, isTransfer = false } = {}) => {
    if (withMe || isTransfer) {
      void queryClient.invalidateQueries({ queryKey: meQuery.queryKey });
    }
    void queryClient.invalidateQueries({ queryKey: teamKeys.members(teamId) });
    void queryClient.invalidateQueries({
      queryKey: teamKeys.invites(teamId),
      refetchType: isTransfer ? 'none' : 'active',
    });
    void queryClient.invalidateQueries({ queryKey: teamKeys.detail(teamId) });
    // 홈의 시작하기(팀원 초대) · 할 일도 멤버에 따라 바뀜
    void queryClient.invalidateQueries({ queryKey: teamKeys.homes() });
  };
};

// TEAM-04. 내 직무를 바꾸면 메뉴가 달라짐
export const useUpdateMember = (teamId: number, myMemberId: number) => {
  const refresh = useRefreshMembers(teamId);
  return useMutation({
    mutationFn: ({
      memberId,
      ...body
    }: MemberUpdateRequest & { memberId: number }) =>
      teamApi.updateMember(teamId, memberId, body),
    onSuccess: (_, { memberId }) =>
      refresh({ withMe: memberId === myMemberId }),
    onError: () => refresh(),
  });
};

// TEAM-05 · 06 · 07 · 08. 위임하면 나는 관리자가 되어 관리 버튼이 사라짐
export const useManageMember = (teamId: number) => {
  const refresh = useRefreshMembers(teamId);
  return useMutation({
    mutationFn: async ({
      action,
      memberId,
    }: {
      action: 'GRANT_ADMIN' | 'REVOKE_ADMIN' | 'TRANSFER_OWNER' | 'REMOVE';
      memberId: number;
    }) => {
      switch (action) {
        case 'REMOVE':
          return teamApi.removeMember(teamId, memberId);
        case 'GRANT_ADMIN':
          await teamApi.grantAdmin(teamId, memberId);
          return null;
        case 'REVOKE_ADMIN':
          await teamApi.revokeAdmin(teamId, memberId);
          return null;
        case 'TRANSFER_OWNER':
          await teamApi.transferOwner(teamId, memberId);
          return null;
      }
    },
    onSuccess: (_, { action }) =>
      refresh({ isTransfer: action === 'TRANSFER_OWNER' }),
    onError: () => refresh(),
  });
};

// TEAM-09. 나간 팀은 고른 팀에서 빼고 내 정보를 새로 받음 (남은 팀이 없으면 첫 화면으로)
// 내 정보를 기다리면 그사이 화면이 내려가 mutate의 완료 처리(이동 · 알림)가 안 불려서 기다리지 않음
export const useLeaveTeam = (teamId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => teamApi.leaveTeam(teamId),
    onSuccess: () => {
      useTeamStore.getState().clearCurrentTeam();
      void queryClient.resetQueries({ queryKey: meQuery.queryKey });
    },
  });
};

// TEAM-11
export const useCreateInvite = (teamId: number) => {
  const queryClient = useQueryClient();
  const refresh = useRefreshMembers(teamId);
  return useMutation({
    mutationFn: (body: TeamInviteCreateRequest) =>
      teamApi.createInvite(teamId, body),
    onSuccess: () => refresh(),
    onError: () =>
      queryClient.invalidateQueries({ queryKey: teamKeys.invites(teamId) }),
  });
};

// TEAM-13 · 14 · 15 · 16. 승인하면 멤버 목록에 바로 들어옴
// 처리한 줄을 다시 누르지 못하게 초대 중 목록을 새로 받을 때까지 기다림 (멤버 · 홈은 승인 때만, 기다리지 않음)
export const useManageInvite = (teamId: number) => {
  const queryClient = useQueryClient();
  const refresh = useRefreshMembers(teamId);
  // 이미 받는 중이면 끊지 않고 그 결과를 같이 기다림 (끊으면 다른 줄의 기다림이 먼저 끝남)
  const refreshInvites = () =>
    queryClient.invalidateQueries(
      { queryKey: teamKeys.invites(teamId) },
      { cancelRefetch: false },
    );
  return useMutation({
    mutationFn: ({
      action,
      inviteId,
    }: {
      action: 'RESEND' | 'CANCEL' | 'APPROVE' | 'REJECT';
      inviteId: number;
    }) => {
      if (action === 'RESEND') return teamApi.resendInvite(teamId, inviteId);
      if (action === 'CANCEL') return teamApi.cancelInvite(teamId, inviteId);
      if (action === 'APPROVE') return teamApi.approveInvite(teamId, inviteId);
      return teamApi.rejectInvite(teamId, inviteId);
    },
    // 승인은 실패해도(이미 누가 승인) 멤버가 바뀌었을 수 있어서 멤버 · 홈까지
    onSettled: (_, __, { action }) => {
      if (action === 'APPROVE') refresh();
      return refreshInvites();
    },
  });
};

export const useProjects = (teamId: number) =>
  useQuery({
    queryKey: teamKeys.projects(teamId),
    queryFn: () => teamApi.getProjects(teamId),
  });

// 지금 고른 팀의 프로젝트 목록과 고른 프로젝트 (고른 게 없거나 목록에 없으면 첫 프로젝트)
export const useCurrentProject = () => {
  const { team } = useMember();
  const currentProjectId = useTeamStore((state) => state.currentProjectId);
  const projectsQuery = useProjects(team.teamId);
  const projects = projectsQuery.data ?? [];
  const project =
    projects.find((item) => item.projectId === currentProjectId) ??
    projects[0] ??
    null;

  return { projectsQuery, projects, project };
};

export const useHome = (projectId: number | undefined) =>
  useQuery({
    queryKey: teamKeys.home(projectId ?? 0),
    queryFn: () => teamApi.getHome(projectId ?? 0),
    enabled: projectId !== undefined,
  });

// 만든 팀을 고르고, 내 정보(팀 · 메뉴)를 새로 받은 뒤에 끝남 (바로 그 팀 화면으로 갈 수 있게)
// 팀은 이미 만들어졌으니 내 정보를 못 받아도 실패로 보지 않음 (다시 눌러 팀이 두 개 생기지 않게)
export const useCreateTeam = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: teamApi.createTeam,
    onSuccess: async ({ teamId }) => {
      useTeamStore.getState().setCurrentTeamId(teamId);
      try {
        await queryClient.fetchQuery({ ...meQuery, staleTime: 0, retry: 2 });
      } catch {
        void queryClient.invalidateQueries({ queryKey: meQuery.queryKey });
      }
    },
  });
};
