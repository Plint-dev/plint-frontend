import { http } from '@/lib/axios';

import type {
  HomeResponse,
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
  // TEAM-15 승인 대기 멤버 승인
  approveInvite: (teamId: number, inviteId: number) =>
    http.post(`/teams/${teamId}/invites/${inviteId}/approve`),
  // TEAM-16 승인 대기 멤버 거절
  rejectInvite: (teamId: number, inviteId: number) =>
    http.post(`/teams/${teamId}/invites/${inviteId}/reject`),
  // TEAM-17 팀 알림 설정 조회
  getNotificationSettings: (teamId: number) =>
    http.get<NotificationSettings>(`/teams/${teamId}/notification-settings`),
  // TEAM-18 팀 알림 설정 저장
  saveNotificationSettings: (
    teamId: number,
    body: NotificationSettingsRequest,
  ) => http.put(`/teams/${teamId}/notification-settings`, body),
  // TEAM-19 프로젝트 목록 조회
  getProjects: (teamId: number) =>
    http.get<ProjectSummary[]>(`/teams/${teamId}/projects`),
  // TEAM-20 홈 조회
  getHome: (projectId: number) =>
    http.get<HomeResponse>(`/projects/${projectId}/home`),
};
