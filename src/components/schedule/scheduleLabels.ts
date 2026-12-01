import type { ScheduleKind } from '@/features/schedule/types';

export interface ScheduleKindStyle {
  label: string;
  group: 'PLAN' | 'TEAM' | 'TASK';
  icon?: string;
  // 캘린더 칸 안의 일정 상자
  className: string;
  // 표시 필터 · 표시 방식에 쓰는 작은 견본
  swatchClassName: string;
}

export const SCHEDULE_KIND: Record<ScheduleKind, ScheduleKindStyle> = {
  VERSION: {
    label: '버전',
    group: 'PLAN',
    icon: '▼',
    className: 'bg-primary-soft text-primary',
    swatchClassName: 'bg-primary-soft text-primary',
  },
  DECISION_DUE: {
    label: '결정 기한',
    group: 'PLAN',
    icon: '◇',
    className: 'bg-conflict-soft text-conflict',
    swatchClassName: 'bg-conflict-soft text-conflict',
  },
  // 팀 일정이 가장 눈에 띄게: 진한 파랑 바탕 + 흰 글자 (다른 종류는 연한 바탕)
  TEAM: {
    label: '팀 일정',
    group: 'TEAM',
    className: 'bg-primary-fill text-on-primary-fill font-semibold',
    swatchClassName: 'bg-primary',
  },
  // 개인 일정: 노란 형광펜 바탕
  PERSONAL: {
    label: '개인 일정',
    group: 'TEAM',
    className: 'bg-highlight text-fg',
    swatchClassName: 'bg-highlight',
  },
  // 면접: 연회색 바탕 (태스크의 파란 테두리와 헷갈리지 않게)
  INTERVIEW: {
    label: '면접',
    group: 'TEAM',
    className: 'bg-secondary text-fg',
    swatchClassName: 'bg-secondary',
  },
  TASK: {
    label: '태스크',
    group: 'TASK',
    className: 'border border-primary bg-surface font-normal text-fg',
    swatchClassName: 'border border-primary bg-surface',
  },
  BLOCKED_TASK: {
    label: '잠긴 태스크',
    group: 'TASK',
    className:
      'border border-dashed border-conflict bg-surface font-normal text-conflict',
    swatchClassName: 'border border-dashed border-conflict bg-surface',
  },
};

export const SCHEDULE_KINDS = Object.keys(SCHEDULE_KIND) as ScheduleKind[];

// 태스크 메뉴가 없는 사람은 태스크 종류를 빼고 보여 줌
export const visibleScheduleKinds = (hasTasks: boolean) =>
  hasTasks
    ? SCHEDULE_KINDS
    : SCHEDULE_KINDS.filter((kind) => SCHEDULE_KIND[kind].group !== 'TASK');

export const SCHEDULE_GROUP_LABEL = {
  PLAN: '기획',
  TEAM: '팀',
  TASK: '태스크',
} as const;

// 조회 기간은 최대 6개월(180일)
export const MAX_PERIOD_DAYS = 180;
