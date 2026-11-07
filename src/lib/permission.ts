import { JOB } from '@/types/code';

import type { Job, Menu } from '@/types/code';

interface MenuAccess {
  menu?: Menu;
  isOwnerOnly?: boolean;
}

interface Viewer {
  menus: readonly Menu[];
  isOwner: boolean;
}

// 메뉴는 서버가 직무로 계산한 menus 기준 (GET /me). 팀원 모집 · 팀 설정은 서버 메뉴에 없어서 대표 관리자 여부로만
export const canSeeMenu = (item: MenuAccess, viewer: Viewer) =>
  item.isOwnerOnly
    ? viewer.isOwner
    : item.menu !== undefined && viewer.menus.includes(item.menu);

// 홈은 관리자 여부로 나뉨 (02a~02c 관리자 · 02d 그 외). 직무는 사이드바 메뉴에만 영향
export const canSeeAdminHome = (viewer: { isAdmin: boolean }) => viewer.isAdmin;

interface RoleViewer {
  jobs: readonly Job[];
  isAdmin: boolean;
}

const isPlanner = (viewer: { jobs: readonly Job[] }) =>
  viewer.jobs.includes(JOB.PLANNER);

// 기획서 올리기 · 새 버전 올리기는 관리자 + 기획
export const canUploadDocument = (viewer: RoleViewer) =>
  viewer.isAdmin && isPlanner(viewer);

// 원문에서 요구사항 바로 추가는 기획 직무면 가능 (관리자가 아니어도). 그 외는 이슈로 제안
export const canAddRequirement = (viewer: { jobs: readonly Job[] }) =>
  isPlanner(viewer);

// 이슈 결정은 관리자. 요구사항이 걸린 이슈는 관리자 + 기획만
export const canDecideIssue = (
  viewer: RoleViewer,
  issue: { hasRequirement: boolean },
) => viewer.isAdmin && (!issue.hasRequirement || isPlanner(viewer));

// 요구사항 우선순위 확정 · 변경은 관리자 + 기획 (REQ-03)
export const canChangeRequirementPriority = (viewer: RoleViewer) =>
  viewer.isAdmin && isPlanner(viewer);

// 일정 화면의 태스크 막대 · 내 태스크만은 태스크 메뉴가 있는 개발 직무만 (기획만 있으면 안 보임)
export const canSeeScheduleTasks = (viewer: { jobs: readonly Job[] }) =>
  viewer.jobs.includes(JOB.FRONTEND) || viewer.jobs.includes(JOB.BACKEND);

// 팀 규칙 추가 · 수정 · 삭제 · 사용 켜고 끄기는 대표 관리자만
export const canManageTeamRules = (viewer: { isOwner: boolean }) =>
  viewer.isOwner;

// 멤버 초대 · 승인 · 권한 변경 · 내보내기는 대표 관리자만
export const canManageMembers = (viewer: { isOwner: boolean }) =>
  viewer.isOwner;

// 피드백 수집 설정(공개 폼 · 자동 수집) · CSV 올리기는 대표 관리자만
export const canManageFeedback = (viewer: { isOwner: boolean }) =>
  viewer.isOwner;
