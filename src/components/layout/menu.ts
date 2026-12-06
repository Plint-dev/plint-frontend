import { canSeeMenu } from '@/lib/permission';
import { JOB, MENU } from '@/types/code';

import type { TeamSettingTab } from '@/lib/permission';
import type { Job, Menu } from '@/types/code';

export type MenuKey =
  | 'home'
  | 'document'
  | 'requirement'
  | 'figma'
  | 'issue'
  | 'task'
  | 'schedule'
  | 'feedback'
  | 'project'
  | 'recruit'
  | 'jobPosts'
  | 'setting'
  | 'mypage';

export interface MenuItem {
  key: MenuKey;
  label: string;
  path: string;
  // 서버 메뉴 키 (GET /me의 menus). 서버 메뉴가 없는 팀원 모집은 isOwnerOnly, 프로젝트 관리는 isAdminOnly, 팀 설정은 isTeamSetting(안의 탭 기준)으로
  menu?: Menu;
  isOwnerOnly?: boolean;
  isAdminOnly?: boolean;
  isTeamSetting?: boolean;
  // 팀 메뉴 권한과 상관없이 모두에게 (마이페이지)
  isEveryone?: boolean;
  // 팀 화면 밖(다른 레이아웃)으로 가는 링크: 이름 옆 ↗ 아이콘, 첫 메뉴로 보내지 않음
  isOutside?: boolean;
  // plannerLabel: 기획 직무에게만 다르게 보이는 이름 (원문 검토 / 그 외 원문 확인)
  // jobs: 하위 메뉴를 볼 수 있는 직무 (없으면 상위 메뉴와 같음)
  children?: {
    label: string;
    plannerLabel?: string;
    path: string;
    jobs?: readonly Job[];
  }[];
}

export interface MenuGroup {
  label?: string;
  items: MenuItem[];
}

// 묶음: 기획 관리 · 프로젝트 협업 · 프로젝트 운영 · 개인 메뉴 (홈은 묶음 없이 맨 위). 묶음 사이 구분선
export const MENU_GROUPS: MenuGroup[] = [
  {
    items: [{ key: 'home', label: '홈', path: '/', menu: MENU.HOME }],
  },
  // 기획서 분석부터 요구사항 · 의사결정까지
  {
    label: '기획 관리',
    items: [
      {
        key: 'document',
        label: '기획서',
        path: '/documents',
        menu: MENU.DOCUMENT,
        children: [
          {
            label: '원문 확인',
            plannerLabel: '원문 검토',
            path: '/documents/review',
          },
          {
            label: '버전 비교',
            path: '/documents/compare',
            jobs: [JOB.PLANNER],
          },
        ],
      },
      {
        key: 'requirement',
        label: '요구사항',
        path: '/requirements',
        menu: MENU.REQUIREMENT,
      },
      { key: 'issue', label: '이슈 / 결정', path: '/issues', menu: MENU.ISSUE },
    ],
  },
  // 직무 간 함께 보는 실제 진행
  {
    label: '프로젝트 협업',
    items: [
      { key: 'task', label: '태스크', path: '/tasks', menu: MENU.TASK },
      {
        key: 'schedule',
        label: '일정',
        path: '/schedule',
        menu: MENU.SCHEDULE,
      },
      // 서버 메뉴 코드가 없어 프로젝트 멤버 모두에게
      { key: 'figma', label: 'Figma', path: '/figma', isEveryone: true },
    ],
  },
  // 사용자 피드백(팀 앱의 피드백 수집)은 메뉴에서만 뺌. 화면 · API는 남겨 둠, 의견은 마이페이지 피드백으로
  // 프로젝트 · 팀 구성 관리
  {
    label: '프로젝트 운영',
    items: [
      {
        key: 'project',
        label: '프로젝트 관리',
        path: '/projects',
        isAdminOnly: true,
      },
      {
        key: 'recruit',
        label: '팀원 모집',
        path: '/recruit',
        isOwnerOnly: true,
      },
      {
        key: 'setting',
        label: '팀 설정',
        path: '/settings',
        isTeamSetting: true,
      },
    ],
  },
  // 프로젝트에 매이지 않는 내 메뉴
  {
    label: '개인 메뉴',
    items: [
      // 18 팀 찾기 모집 공고 (팀 화면 밖). 관리자도 다른 팀에 지원할 수 있어 모두에게
      {
        key: 'jobPosts',
        label: '모집 공고',
        path: '/find-team',
        isEveryone: true,
        isOutside: true,
      },
      { key: 'mypage', label: '마이페이지', path: '/mypage', isEveryone: true },
    ],
  },
];

// 볼 수 있는 첫 메뉴 화면 (홈이 없는 직무 · 권한 없는 주소에서 보낼 곳). 하위 메뉴가 있으면 첫 하위 화면
export const getFirstMenuPath = (viewer: {
  menus: readonly Menu[];
  isOwner: boolean;
  isAdmin: boolean;
}) => {
  for (const group of MENU_GROUPS) {
    for (const item of group.items) {
      if (!item.isOutside && canSeeMenu(item, viewer))
        return item.children?.[0].path ?? item.path;
    }
  }
  return '/';
};

// 팀 · 프로젝트를 바꾼 뒤 갈 곳: 같은 메뉴 화면. 상세(번호가 든 주소)면 그 메뉴의 목록으로
// 새 팀에서 볼 수 없는 메뉴면 RequireMenu가 볼 수 있는 첫 메뉴(보통 홈)로 보냄
export const getSwitchPath = (pathname: string) => {
  const isDetail = pathname.split('/').some((segment) => /^\d+$/.test(segment));
  if (!isDetail) return pathname;
  const item = MENU_GROUPS.flatMap((group) => group.items)
    .filter((menu) => menu.path !== '/' && pathname.startsWith(`${menu.path}/`))
    .sort((a, b) => b.path.length - a.path.length)[0];
  if (!item) return '/';
  return item.children?.[0].path ?? item.path;
};

// 주소의 ?tab= 값 (알림 · 홈에서 탭을 골라 들어옴)
export const TEAM_SETTING_TAB_PARAM: Record<TeamSettingTab, string> = {
  RULE: 'rules',
  MEMBER: 'members',
  INFO: 'info',
};

export const teamSettingPath = (tab: TeamSettingTab) =>
  `/settings?tab=${TEAM_SETTING_TAB_PARAM[tab]}`;
