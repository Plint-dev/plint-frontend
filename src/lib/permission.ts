import type { Job } from '@/types/code';

interface MenuAccess {
  jobs: readonly Job[];
  isOwnerOnly?: boolean;
}

interface Viewer {
  jobs: readonly Job[];
  isOwner: boolean;
}

// 메뉴는 직무 기준. 직무가 여러 개면 하나라도 맞으면 노출 (관리자여도 직무 규칙은 같음)
export const canSeeMenu = (menu: MenuAccess, viewer: Viewer) =>
  (!menu.isOwnerOnly || viewer.isOwner) &&
  menu.jobs.some((job) => viewer.jobs.includes(job));

// 홈은 관리자 여부로 나뉨 (02a~02c 관리자 · 02d 그 외). 직무는 사이드바 메뉴에만 영향
export const canSeeAdminHome = (viewer: { isAdmin: boolean }) => viewer.isAdmin;
