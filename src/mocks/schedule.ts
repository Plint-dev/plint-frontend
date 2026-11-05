// TODO: 일정 API 연결 후 조회 값으로 교체
// 날짜는 Asia/Seoul 기준 'YYYY-MM-DD', 시간은 'HH:mm'

export type ScheduleKind =
  | 'VERSION'
  | 'DECISION_DONE'
  | 'DECISION_DUE'
  | 'TEAM'
  // 공개 범위가 개인인 일정. 나에게만 보임
  | 'PERSONAL'
  | 'INTERVIEW';

export type ScheduleVisibility = 'TEAM' | 'PERSONAL';

export interface ScheduleEvent {
  id: number;
  kind: ScheduleKind;
  title: string;
  startDate: string;
  endDate: string;
  startTime?: string;
  endTime?: string;
  visibility?: ScheduleVisibility;
  memo?: string;
  // 누르면 이동할 화면 (버전 비교 · 이슈 상세)
  link?: string;
}

export interface ScheduleTask {
  id: number;
  label: string;
  title: string;
  assignee: string;
  startDate: string;
  endDate: string;
  // 선행 이슈 결정 전이라 시작 못 함 (주황 점선)
  blockedBy?: string;
}

// 시안 기준 날짜. 오늘 버튼 · 오늘 표시가 이 날짜를 씀
export const MOCK_SCHEDULE_TODAY = '2026-10-14';

export const MOCK_SCHEDULE_VIEWER = '박도현';

export const MOCK_SCHEDULE_EVENTS: ScheduleEvent[] = [
  {
    id: 1,
    kind: 'TEAM',
    title: '회의',
    startDate: '2026-10-12',
    endDate: '2026-10-12',
    visibility: 'TEAM',
  },
  {
    id: 2,
    kind: 'INTERVIEW',
    title: '면접',
    startDate: '2026-10-14',
    endDate: '2026-10-14',
    startTime: '16:00',
    endTime: '16:30',
  },
  {
    id: 3,
    kind: 'VERSION',
    title: 'v2 · 변경 6',
    startDate: '2026-10-14',
    endDate: '2026-10-14',
    link: '/documents/compare',
  },
  {
    id: 4,
    kind: 'VERSION',
    title: 'v2.1 · I-04 반영',
    startDate: '2026-10-15',
    endDate: '2026-10-15',
    link: '/documents/compare',
  },
  {
    id: 5,
    kind: 'DECISION_DONE',
    title: 'I-04 결정',
    startDate: '2026-10-15',
    endDate: '2026-10-15',
    link: '/issues/4',
  },
  {
    id: 6,
    kind: 'TEAM',
    title: '멘토링',
    startDate: '2026-10-16',
    endDate: '2026-10-16',
    startTime: '20:00',
    endTime: '21:00',
    visibility: 'TEAM',
  },
  {
    id: 7,
    kind: 'DECISION_DUE',
    title: 'I-05 결정 기한',
    startDate: '2026-10-16',
    endDate: '2026-10-16',
    link: '/issues/5',
  },
  {
    id: 8,
    kind: 'DECISION_DUE',
    title: 'I-06 결정 기한',
    startDate: '2026-10-19',
    endDate: '2026-10-19',
    link: '/issues/6',
  },
  {
    id: 9,
    kind: 'TEAM',
    title: '회의',
    startDate: '2026-10-20',
    endDate: '2026-10-20',
    visibility: 'TEAM',
  },
  {
    id: 11,
    kind: 'PERSONAL',
    title: '병원 예약',
    startDate: '2026-10-22',
    endDate: '2026-10-22',
    startTime: '14:00',
    endTime: '15:00',
    visibility: 'PERSONAL',
  },
  {
    id: 10,
    kind: 'TEAM',
    title: '공모전 1차 제출',
    startDate: '2026-10-28',
    endDate: '2026-10-28',
    visibility: 'TEAM',
  },
];

// 개발 직무에게만 보이는 태스크 막대 (12f)
export const MOCK_SCHEDULE_TASKS: ScheduleTask[] = [
  {
    id: 8,
    label: 'T-08',
    title: '가입 폼 UI · v2 변경',
    assignee: '박도현',
    startDate: '2026-10-19',
    endDate: '2026-10-23',
  },
  {
    id: 12,
    label: 'T-12',
    title: '결제 실패 안내',
    assignee: '박도현',
    startDate: '2026-10-26',
    endDate: '2026-10-30',
    blockedBy: 'I-05',
  },
  {
    id: 14,
    label: 'T-14',
    title: '주문 목록 API',
    assignee: '정민호',
    startDate: '2026-10-06',
    endDate: '2026-10-08',
  },
];
