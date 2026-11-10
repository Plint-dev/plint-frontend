import { http } from '@/lib/axios';

import type {
  HomeResponse,
  ProjectSummary,
  TeamCreateRequest,
  TeamCreateResponse,
  TeamMember,
} from '@/features/team/types';

export const teamApi = {
  // TEAM-01 팀 만들기
  createTeam: (body: TeamCreateRequest) =>
    http.post<TeamCreateResponse>('/teams', body),
  // TEAM-03 멤버 목록 조회
  getMembers: (teamId: number) =>
    http.get<TeamMember[]>(`/teams/${teamId}/members`),
  // TEAM-19 프로젝트 목록 조회
  getProjects: (teamId: number) =>
    http.get<ProjectSummary[]>(`/teams/${teamId}/projects`),
  // TEAM-20 홈 조회
  getHome: (projectId: number) =>
    http.get<HomeResponse>(`/projects/${projectId}/home`),
};
