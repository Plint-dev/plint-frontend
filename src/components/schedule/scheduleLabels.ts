import type { ScheduleKind } from '@/features/schedule/types';

export interface ScheduleKindStyle {
  label: string;
  group: 'PLAN' | 'TEAM';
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
    className: 'bg-primary text-white font-semibold',
    swatchClassName: 'bg-primary',
  },
  // 개인 일정: 연회색 바탕 (점선 없이)
  PERSONAL: {
    label: '개인 일정',
    group: 'TEAM',
    className: 'bg-secondary text-fg',
    swatchClassName: 'bg-secondary',
  },
  INTERVIEW: {
    label: '면접',
    group: 'TEAM',
    className: 'border border-primary bg-surface text-primary',
    swatchClassName: 'border border-primary bg-surface',
  },
};

export const SCHEDULE_KINDS = Object.keys(SCHEDULE_KIND) as ScheduleKind[];

export const SCHEDULE_GROUP_LABEL = { PLAN: '기획', TEAM: '팀' } as const;

// 조회 기간은 최대 6개월(180일)
export const MAX_PERIOD_DAYS = 180;
