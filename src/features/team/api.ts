import { http } from '@/lib/axios';

import type {
  HomeResponse,
  ProjectSummary,
  TeamCreateRequest,
  TeamCreateResponse,
  TeamInfo,
  TeamMember,
  TeamUpdateRequest,
  TeamUpdateResponse,
} from '@/features/team/types';

export const teamApi = {
  // TEAM-01 팀 만들기
  createTeam: (body: TeamCreateRequest) =>
    http.post<TeamCreateResponse>('/teams', body),
  // TEAM-02 팀 정보 조회
  getTeam: (teamId: number) => http.get<TeamInfo>(`/teams/${teamId}`),
  // TEAM-10 팀 이름 · 로고 변경 (form-data)
  updateTeam: (teamId: number, { name, removeLogo }: TeamUpdateRequest) => {
    const form = new FormData();
    if (name !== undefined) form.append('name', name);
    if (removeLogo) form.append('removeLogo', 'true');
    return http.patch<TeamUpdateResponse>(`/teams/${teamId}`, form);
  },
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
