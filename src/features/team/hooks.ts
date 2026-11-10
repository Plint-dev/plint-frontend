import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { meQuery } from '@/features/auth/hooks';
import { useMember } from '@/features/auth/member';
import { teamApi } from '@/features/team/api';
import type { TeamInfo, TeamUpdateRequest } from '@/features/team/types';
import { useTeamStore } from '@/store/teamStore';

export const teamKeys = {
  all: ['team'] as const,
  projects: (teamId: number) => [...teamKeys.all, 'projects', teamId] as const,
  homes: () => [...teamKeys.all, 'home'] as const,
  home: (projectId: number) => [...teamKeys.homes(), projectId] as const,
  members: (teamId: number) => [...teamKeys.all, 'members', teamId] as const,
  detail: (teamId: number) => [...teamKeys.all, 'detail', teamId] as const,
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
