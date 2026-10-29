import { JOB } from '@/types/code';

import type { Job } from '@/types/code';

export type MenuKey =
  | 'home'
  | 'document'
  | 'requirement'
  | 'issue'
  | 'task'
  | 'schedule'
  | 'feedback'
  | 'teamRule'
  | 'member'
  | 'recruit'
  | 'setting';

export interface MenuItem {
  key: MenuKey;
  label: string;
  path: string;
  jobs: readonly Job[];
  isOwnerOnly?: boolean;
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

const ALL_JOBS = Object.values(JOB);
const PLANNER_AND_DEV = [JOB.PLANNER, JOB.FRONTEND, JOB.BACKEND];
const DEV = [JOB.FRONTEND, JOB.BACKEND];

// 순서 · 묶음은 Figma 사이드바 v3 기준
export const MENU_GROUPS: MenuGroup[] = [
  {
    // TODO: 디자인 · QA 메뉴 미정 — 임시로 홈 + 이슈
    items: [{ key: 'home', label: '홈', path: '/', jobs: ALL_JOBS }],
  },
  {
    label: '기획',
    items: [
      {
        key: 'document',
        label: '기획서',
        path: '/documents',
        // 원문은 모든 직무가 봄. 고치는 기능은 기획 (원문 검토 화면에서 나뉨), 버전 비교는 기획만
        jobs: ALL_JOBS,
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
        jobs: [JOB.PLANNER],
      },
    ],
  },
  {
    label: '결정',
    items: [
      { key: 'issue', label: '이슈·결정', path: '/issues', jobs: ALL_JOBS },
    ],
  },
  {
    label: '실행',
    items: [
      { key: 'task', label: '태스크', path: '/tasks', jobs: DEV },
      {
        key: 'schedule',
        label: '일정',
        path: '/schedule',
        jobs: PLANNER_AND_DEV,
      },
    ],
  },
  {
    label: '피드백',
    items: [
      {
        key: 'feedback',
        label: '사용자 피드백',
        path: '/feedback',
        jobs: PLANNER_AND_DEV,
      },
    ],
  },
  {
    label: '팀',
    items: [
      {
        key: 'teamRule',
        label: '팀 규칙',
        path: '/team-rules',
        jobs: PLANNER_AND_DEV,
      },
      {
        key: 'member',
        label: '멤버·역할',
        path: '/members',
        jobs: PLANNER_AND_DEV,
      },
      {
        key: 'recruit',
        label: '팀원 모집',
        path: '/recruit',
        jobs: ALL_JOBS,
        isOwnerOnly: true,
      },
      {
        key: 'setting',
        label: '팀 설정',
        path: '/settings',
        jobs: ALL_JOBS,
        isOwnerOnly: true,
      },
    ],
  },
];
