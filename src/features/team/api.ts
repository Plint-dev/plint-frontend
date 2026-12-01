import { http } from '@/lib/axios';

import type {
  HomeResponse,
  ProjectHiddenResponse,
  ProjectRenameResponse,
  ProjectSummary,
  TeamCreateRequest,
  TeamCreateResponse,
  MemberRemoveResponse,
  MemberUpdateRequest,
  NotificationSettings,
  NotificationSettingsRequest,
  TeamInfo,
  TeamInvite,
  TeamInviteCreateRequest,
  TeamInviteCreateResponse,
  TeamInviteResendResponse,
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
  // TEAM-10 팀 이름 · 로고 · 도메인 · 회사 색상 변경 (form-data)
  updateTeam: (
    teamId: number,
    { name, logo, removeLogo, emailDomain, brandColor }: TeamUpdateRequest,
  ) => {
    const form = new FormData();
    if (name !== undefined) form.append('name', name);
    if (logo) form.append('logo', logo);
    if (removeLogo) form.append('removeLogo', 'true');
    if (emailDomain !== undefined) form.append('emailDomain', emailDomain);
    if (brandColor !== undefined) form.append('brandColor', brandColor);
    return http.patch<TeamUpdateResponse>(`/teams/${teamId}`, form);
  },
  // TEAM-03 멤버 목록 조회
  getMembers: (teamId: number) =>
    http.get<TeamMember[]>(`/teams/${teamId}/members`),
  // TEAM-04 직무 · 분야 수정
  updateMember: (teamId: number, memberId: number, body: MemberUpdateRequest) =>
    http.patch(`/teams/${teamId}/members/${memberId}`, body),
  // TEAM-05 관리자로 지정
  grantAdmin: (teamId: number, memberId: number) =>
    http.put(`/teams/${teamId}/members/${memberId}/admin`),
  // TEAM-06 관리자 해제
  revokeAdmin: (teamId: number, memberId: number) =>
    http.delete(`/teams/${teamId}/members/${memberId}/admin`),
  // TEAM-07 대표 관리자 위임 (관리자에게만)
  transferOwner: (teamId: number, memberId: number) =>
    http.post(`/teams/${teamId}/owner`, { memberId }),
  // TEAM-08 팀에서 내보내기
  removeMember: (teamId: number, memberId: number) =>
    http.delete<MemberRemoveResponse>(`/teams/${teamId}/members/${memberId}`),
  // TEAM-09 팀 나가기
  leaveTeam: (teamId: number) => http.delete(`/teams/${teamId}/members/me`),
  // TEAM-11 멤버 초대
  createInvite: (teamId: number, body: TeamInviteCreateRequest) =>
    http.post<TeamInviteCreateResponse>(`/teams/${teamId}/invites`, body),
  // TEAM-12 초대 중 목록
  getInvites: (teamId: number) =>
    http.get<TeamInvite[]>(`/teams/${teamId}/invites`),
  // TEAM-13 다시 보내기 (만료일 다시 3일, 링크만 만든 초대는 메일 없이 기한만)
  resendInvite: (teamId: number, inviteId: number) =>
    http.post<TeamInviteResendResponse>(
      `/teams/${teamId}/invites/${inviteId}/resend`,
    ),
  // TEAM-14 초대 취소 · 삭제 (수락 전 · 만료)
  cancelInvite: (teamId: number, inviteId: number) =>
    http.delete(`/teams/${teamId}/invites/${inviteId}`),
  // TEAM-17 내 알림 설정 조회 (모든 팀에 적용)
  getNotificationSettings: () =>
    http.get<NotificationSettings>('/me/notification-settings'),
  // TEAM-18 내 알림 설정 저장
  saveNotificationSettings: (body: NotificationSettingsRequest) =>
    http.put('/me/notification-settings', body),
  // TEAM-19 프로젝트 목록 조회 (숨긴 프로젝트는 includeHidden일 때만)
  getProjects: (teamId: number, includeHidden = false) =>
    http.get<ProjectSummary[]>(`/teams/${teamId}/projects`, {
      params: includeHidden ? { includeHidden } : undefined,
    }),
  // 기획서 없이 이름만으로 프로젝트 만들기 (관리자 + 기획)
  createEmptyProject: (teamId: number, name: string) =>
    http.post<ProjectSummary>(`/teams/${teamId}/projects/empty`, { name }),
  // 프로젝트 숨기기 · 다시 보이기 (백엔드 #176, 관리자 + 기획)
  hideProject: (projectId: number) =>
    http.put<ProjectHiddenResponse>(`/projects/${projectId}/hidden`),
  unhideProject: (projectId: number) =>
    http.delete<ProjectHiddenResponse>(`/projects/${projectId}/hidden`),
  // 프로젝트 이름 바꾸기 (관리자 + 기획). 같은 팀에 같은 이름이 있으면 409
  renameProject: (projectId: number, name: string) =>
    http.patch<ProjectRenameResponse>(`/projects/${projectId}`, { name }),
  // 프로젝트 삭제: 이름을 그대로 보내야 함 (백엔드 #176)
  deleteProject: (projectId: number, name: string) =>
    http.delete(`/projects/${projectId}`, { data: { name } }),
  // 팀 해체: 대표 관리자만, 팀 이름을 그대로 보내야 함 (백엔드 #176)
  disbandTeam: (teamId: number, name: string) =>
    http.delete(`/teams/${teamId}`, { data: { name } }),
  // TEAM-20 홈 조회
  getHome: (projectId: number) =>
    http.get<HomeResponse>(`/projects/${projectId}/home`),
};
