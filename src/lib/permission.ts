import { JOB, MENU } from '@/types/code';

import type { Job, Menu } from '@/types/code';

interface MenuAccess {
  menu?: Menu;
  isOwnerOnly?: boolean;
  isAdminOnly?: boolean;
  isEveryone?: boolean;
  // 관리자(대표 관리자 포함)가 아닌 사람만 (모집 공고)
  isMemberOnly?: boolean;
  // 팀 설정: 안의 탭(팀 규칙 · 멤버 · 역할 · 팀 정보) 중 하나라도 볼 수 있으면
  isTeamSetting?: boolean;
}

interface Viewer {
  menus: readonly Menu[];
  isOwner: boolean;
  isAdmin: boolean;
}

// 메뉴는 서버가 직무로 계산한 menus 기준 (GET /me). 서버 메뉴가 없는 팀원 모집은 대표 관리자, 팀 설정은 관리자 여부로만
export const canSeeMenu = (item: MenuAccess, viewer: Viewer) => {
  if (item.isEveryone) return true;
  if (item.isMemberOnly) return !viewer.isAdmin && !viewer.isOwner;
  if (item.isTeamSetting) return getTeamSettingTabs(viewer).length > 0;
  if (item.isOwnerOnly) return viewer.isOwner;
  if (item.isAdminOnly) return viewer.isAdmin;
  return item.menu !== undefined && viewer.menus.includes(item.menu);
};

// 팀 설정의 팀 정보(이름 · 로고 · 도메인)는 대표 관리자만. 알림 탭은 관리자 누구나
export const canEditTeamInfo = (viewer: { isOwner: boolean }) => viewer.isOwner;

// 팀 설정 탭: 팀 규칙 · 멤버 · 역할은 서버 메뉴 기준(보기 전용 포함), 팀 정보(팀 해체 포함)는 대표 관리자
export type TeamSettingTab = 'RULE' | 'MEMBER' | 'INFO';

export const getTeamSettingTabs = (viewer: Viewer): TeamSettingTab[] => {
  const tabs: TeamSettingTab[] = [];
  if (viewer.menus.includes(MENU.TEAM_RULE)) tabs.push('RULE');
  if (viewer.menus.includes(MENU.MEMBER)) tabs.push('MEMBER');
  if (canEditTeamInfo(viewer)) tabs.push('INFO');
  return tabs;
};

// 홈은 관리자 여부로 나뉨 (02a~02c 관리자 · 02d 그 외). 직무는 사이드바 메뉴에만 영향
export const canSeeAdminHome = (viewer: { isAdmin: boolean }) => viewer.isAdmin;

interface RoleViewer {
  jobs: readonly Job[];
  isAdmin: boolean;
}

export const isPlanner = (viewer: { jobs: readonly Job[] }) =>
  viewer.jobs.includes(JOB.PLANNER);

// 기획서 올리기 · 새 버전 올리기는 관리자 + 기획
export const canUploadDocument = (viewer: RoleViewer) =>
  viewer.isAdmin && isPlanner(viewer);

// 원문에서 요구사항 바로 추가는 기획 직무면 가능 (관리자가 아니어도). 그 외는 이슈로 제안
export const canAddRequirement = (viewer: { jobs: readonly Job[] }) =>
  isPlanner(viewer);

// 요구사항 우선순위 확정 · 변경은 관리자 + 기획 (REQ-03)
export const canChangeRequirementPriority = (viewer: RoleViewer) =>
  viewer.isAdmin && isPlanner(viewer);

// 일정 화면의 태스크 막대 · 내 태스크만은 태스크 메뉴가 있는 사람만 (사이드바와 같은 기준)
export const canSeeScheduleTasks = (viewer: { menus: readonly Menu[] }) =>
  viewer.menus.includes(MENU.TASK);

// 팀 규칙 추가 · 수정 · 삭제 · 사용 켜고 끄기는 대표 관리자만
export const canManageTeamRules = (viewer: { isOwner: boolean }) =>
  viewer.isOwner;

// 멤버 초대 · 승인 · 권한 변경 · 내보내기는 대표 관리자만
export const canManageMembers = (viewer: { isOwner: boolean }) =>
  viewer.isOwner;

// 피드백 수집 설정(공개 폼 · 자동 수집) · CSV 올리기는 대표 관리자만
export const canManageFeedback = (viewer: { isOwner: boolean }) =>
  viewer.isOwner;
