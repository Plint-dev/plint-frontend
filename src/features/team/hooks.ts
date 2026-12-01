import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { meQuery } from '@/features/auth/hooks';
import { useMember } from '@/features/auth/member';
import { teamApi } from '@/features/team/api';
import { isApiError } from '@/lib/apiError';
import { daysLeftUntil } from '@/lib/date';

import type {
  MemberUpdateRequest,
  NotificationSettingsRequest,
  ProjectSummary,
  TeamInfo,
  TeamInvite,
  TeamInviteCreateRequest,
  TeamUpdateRequest,
} from '@/features/team/types';
import { useTeamStore } from '@/store/teamStore';

export const teamKeys = {
  all: ['team'] as const,
  allProjects: () => [...teamKeys.all, 'projects'] as const,
  projects: (teamId: number) => [...teamKeys.allProjects(), teamId] as const,
  // 팀 설정 프로젝트 탭: 숨긴 프로젝트까지 (projects 아래라 같이 무효화됨)
  projectsWithHidden: (teamId: number) =>
    [...teamKeys.projects(teamId), 'with-hidden'] as const,
  homes: () => [...teamKeys.all, 'home'] as const,
  home: (projectId: number) => [...teamKeys.homes(), projectId] as const,
  members: (teamId: number) => [...teamKeys.all, 'members', teamId] as const,
  detail: (teamId: number) => [...teamKeys.all, 'detail', teamId] as const,
  invites: (teamId: number) => [...teamKeys.all, 'invites', teamId] as const,
  // 내 알림 설정 (팀과 상관없이 하나)
  notificationSettings: () =>
    [...teamKeys.all, 'notification-settings'] as const,
};

// TEAM-02
export const useTeam = (teamId: number) =>
  useQuery({
    queryKey: teamKeys.detail(teamId),
    queryFn: () => teamApi.getTeam(teamId),
  });

// TEAM-10. 팀 이름은 내 정보(상단 바 팀 목록) · 홈(시작하기)에도 나와서 함께 바꿈
// 도메인을 비우면 서버가 메일 없이 만든 링크 초대를 취소해서 초대 중 목록도 다시 받음
export const useUpdateTeam = (teamId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: TeamUpdateRequest) => teamApi.updateTeam(teamId, body),
    // 바뀐 값은 응답으로 바로 반영하고, 홈은 기다리지 않고 다시 받음
    onSuccess: (updated) => {
      queryClient.setQueryData<TeamInfo>(teamKeys.detail(teamId), (prev) =>
        prev
          ? {
              ...prev,
              name: updated.name,
              logoUrl: updated.logoUrl,
              brandColor: updated.brandColor,
              emailDomain: updated.emailDomain,
            }
          : prev,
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
      void queryClient.invalidateQueries({
        queryKey: teamKeys.invites(teamId),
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
// 위임하면 내 정보의 대표 표시를 바로 내려서, 관리 버튼 · 초대 중 목록(대표 전용)이 즉시 사라지게 함 (403 방지)
const useRefreshMembers = (teamId: number) => {
  const queryClient = useQueryClient();
  return ({ withMe = false, isTransfer = false } = {}) => {
    if (isTransfer) {
      queryClient.setQueryData(meQuery.queryKey, (prev) =>
        prev
          ? {
              ...prev,
              teams: prev.teams.map((item) =>
                item.teamId === teamId
                  ? { ...item, isOwner: false, isAdmin: true }
                  : item,
              ),
            }
          : prev,
      );
      queryClient.removeQueries({ queryKey: teamKeys.invites(teamId) });
    } else {
      void queryClient.invalidateQueries({
        queryKey: teamKeys.invites(teamId),
      });
    }
    if (withMe || isTransfer) {
      void queryClient.invalidateQueries({ queryKey: meQuery.queryKey });
    }
    void queryClient.invalidateQueries({ queryKey: teamKeys.members(teamId) });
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
    // 권한이 바뀌어 실패(403)한 경우는 전체 처리(ForbiddenHandler)가 내 정보를 다시 받음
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
    // 권한이 바뀌어 실패(403)한 경우는 전체 처리(ForbiddenHandler)가 내 정보를 다시 받음
    onError: () => refresh(),
  });
};

// TEAM-09. 고른 팀 비우기 · 이동 · 내 정보 새로 받기는 화면에서 순서대로 함 (먼저 비우면 화면이 내려가 완료 처리가 안 불림)
export const useLeaveTeam = (teamId: number) =>
  useMutation({ mutationFn: () => teamApi.leaveTeam(teamId) });

// TEAM-11. 초대는 멤버를 바꾸지 않아서 초대 중 목록 · 홈(시작하기)만 다시 받음
// 도메인 때문에 막혔으면 다른 탭에서 팀 도메인이 바뀐 것이라 팀 정보도 다시 받음
export const useCreateInvite = (teamId: number) => {
  const queryClient = useQueryClient();
  const refreshInvites = () =>
    void queryClient.invalidateQueries({ queryKey: teamKeys.invites(teamId) });
  return useMutation({
    mutationFn: (body: TeamInviteCreateRequest) =>
      teamApi.createInvite(teamId, body),
    onSuccess: () => {
      refreshInvites();
      void queryClient.invalidateQueries({ queryKey: teamKeys.homes() });
    },
    onError: (error) => {
      refreshInvites();
      if (
        isApiError(error, 'INVITE_400_EMAIL_REQUIRED') ||
        isApiError(error, 'INVITE_400_EMAIL_DOMAIN_MISMATCH')
      ) {
        void queryClient.invalidateQueries({
          queryKey: teamKeys.detail(teamId),
        });
      }
    },
  });
};

// TEAM-13 · 14. 처리한 줄은 응답이 오면 바로 목록에서 빼거나(취소) 기한을 고쳐서(다시 보내기)
// 다시 받기를 기다리지 않아도 같은 줄을 또 누르지 않게 함
export const useManageInvite = (teamId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      action,
      inviteId,
    }: {
      action: 'RESEND' | 'CANCEL';
      inviteId: number;
    }) => {
      switch (action) {
        case 'RESEND':
          return teamApi.resendInvite(teamId, inviteId);
        case 'CANCEL':
          await teamApi.cancelInvite(teamId, inviteId);
          return null;
      }
    },
    onSuccess: (resent, { inviteId }) => {
      queryClient.setQueryData<TeamInvite[]>(
        teamKeys.invites(teamId),
        (prev) =>
          resent
            ? prev?.map((invite) =>
                invite.inviteId === inviteId
                  ? {
                      ...invite,
                      status: resent.status,
                      daysLeft: daysLeftUntil(resent.expiresAt),
                    }
                  : invite,
              )
            : prev?.filter((invite) => invite.inviteId !== inviteId),
      );
    },
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: teamKeys.invites(teamId),
      });
      // 홈 시작하기의 팀원 초대 단계가 초대 수에 따라 바뀜
      void queryClient.invalidateQueries({ queryKey: teamKeys.homes() });
    },
  });
};

// TEAM-17
export const useNotificationSettings = () =>
  useQuery({
    queryKey: teamKeys.notificationSettings(),
    queryFn: teamApi.getNotificationSettings,
  });

// TEAM-18. 저장 뒤 서버가 정리한 값(요약 시간 순서 등)으로 다시 받음
export const useSaveNotificationSettings = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: NotificationSettingsRequest) =>
      teamApi.saveNotificationSettings(body),
    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: teamKeys.notificationSettings(),
      }),
  });
};

export const useProjects = (teamId: number, isEnabled = true) =>
  useQuery({
    queryKey: teamKeys.projects(teamId),
    queryFn: () => teamApi.getProjects(teamId),
    enabled: isEnabled,
  });

// 팀 설정 프로젝트 탭 (숨긴 프로젝트 포함)
export const useProjectsWithHidden = (teamId: number) =>
  useQuery({
    queryKey: teamKeys.projectsWithHidden(teamId),
    queryFn: () => teamApi.getProjects(teamId, true),
  });

// 기획서 없이 프로젝트 만들기. 바로 고를 수 있게 받아 둔 목록 맨 앞에 넣고(최근에 만든 순) 다시 받음
export const useCreateEmptyProject = (teamId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (name: string) => teamApi.createEmptyProject(teamId, name),
    onSuccess: (project) => {
      queryClient.setQueriesData<ProjectSummary[]>(
        { queryKey: teamKeys.projects(teamId) },
        (projects) => projects && [project, ...projects],
      );
      void queryClient.invalidateQueries({
        queryKey: teamKeys.projects(teamId),
      });
    },
  });
};

// 프로젝트 숨기기 · 다시 보이기 · 삭제. 상단 바 목록 · 홈도 바뀌어서 함께 다시 받음
// 지금 보던 프로젝트가 빠지면 useCurrentProject가 남은 첫 프로젝트로 바꿈
export const useManageProject = (teamId: number) => {
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: teamKeys.projects(teamId) });
    void queryClient.invalidateQueries({ queryKey: teamKeys.homes() });
  };
  return useMutation({
    mutationFn: async ({
      action,
      projectId,
      name,
    }: {
      action: 'RENAME' | 'HIDE' | 'UNHIDE' | 'DELETE';
      projectId: number;
      name?: string;
    }) => {
      switch (action) {
        case 'RENAME':
          await teamApi.renameProject(projectId, name ?? '');
          return;
        case 'HIDE':
          await teamApi.hideProject(projectId);
          return;
        case 'UNHIDE':
          await teamApi.unhideProject(projectId);
          return;
        case 'DELETE':
          await teamApi.deleteProject(projectId, name ?? '');
          return;
      }
    },
    onSuccess: (_, { action, projectId, name }) => {
      if (action === 'RENAME' && name !== undefined) {
        // 다시 받기 전에도 상단 바 · 목록에 새 이름이 바로 보이게 캐시를 고침
        queryClient.setQueriesData<ProjectSummary[]>(
          { queryKey: teamKeys.projects(teamId) },
          (projects) =>
            projects?.map((project) =>
              project.projectId === projectId ? { ...project, name } : project,
            ),
        );
        // 팀 규칙 적용 프로젝트 · 알림처럼 프로젝트 이름이 든 다른 응답도 새로 받음
        void queryClient.invalidateQueries();
        return;
      }
      refresh();
    },
    // 이미 다른 사람이 숨기거나 지웠을 수 있어 실패해도 다시 받음
    onError: refresh,
  });
};

// 팀 해체. 고른 팀 비우기 · 이동 · 내 정보 새로 받기는 화면에서 순서대로 함 (팀 나가기와 같음)
export const useDisbandTeam = (teamId: number) =>
  useMutation({
    mutationFn: (name: string) => teamApi.disbandTeam(teamId, name),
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
