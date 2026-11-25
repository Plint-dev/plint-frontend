import { JOB_LABEL } from '@/types/code';

import type {
  ApplicantStage,
  Period,
  PostStatus,
  ProjectStage,
  RoleCount,
  WorkType,
} from '@/features/matching/types';

// 팀원 모집 공고 상태
export const POST_STATUS_LABEL: Record<PostStatus, string> = {
  DRAFT: '임시 저장',
  OPEN: '게시 중',
  CLOSED: '마감',
};

// '디자인 1명 · 백엔드 2명'
export const formatRoleCounts = (roles: RoleCount[]) =>
  roles
    .map((role) => `${JOB_LABEL[role.role]} ${role.headcount}명`)
    .join(' · ');

export const PHASE_LABEL: Record<ProjectStage, string> = {
  PLANNING: '기획 중',
  DEVELOPING: '개발 중',
  PRE_LAUNCH: '출시 직전',
};

export const WORK_TYPE_LABEL: Record<WorkType, string> = {
  ONLINE: '온라인',
  OFFLINE: '오프라인',
  BOTH: '온라인 + 오프라인',
};

export const STAGE_LABEL: Record<ApplicantStage, string> = {
  APPLIED: '지원',
  DOC_PASSED: '서류 통과',
  INTERVIEW: '면접',
  ACCEPTED: '합격',
  REJECTED: '불합격',
};

export const STAGES = Object.keys(STAGE_LABEL) as ApplicantStage[];

// 다음 단계 (한 번에 한 단계씩만). 면접 없는 공고는 서류 통과 다음이 합격
export const nextStage = (
  stage: ApplicantStage,
  hasInterview: boolean,
): ApplicantStage | null => {
  if (stage === 'APPLIED') return 'DOC_PASSED';
  if (stage === 'DOC_PASSED') return hasInterview ? 'INTERVIEW' : 'ACCEPTED';
  if (stage === 'INTERVIEW') return 'ACCEPTED';
  return null;
};

export const STAGE_DOT: Record<ApplicantStage, string> = {
  APPLIED: 'bg-dot-gray',
  DOC_PASSED: 'bg-primary',
  INTERVIEW: 'bg-conflict',
  ACCEPTED: 'bg-success',
  REJECTED: 'bg-danger',
};

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];
const pad = (value: number) => String(value).padStart(2, '0');

// 'YYYY-MM-DD' → 'M/D'
export const formatDay = (value: string) =>
  `${Number(value.slice(5, 7))}/${Number(value.slice(8, 10))}`;

// 'YYYY-MM-DD' → 'M/D (요일)'
export const formatDayWithWeekday = (value: string) => {
  const date = new Date(`${value}T00:00:00`);
  return `${formatDay(value)} (${WEEKDAYS[date.getDay()]})`;
};

export const formatPeriod = (period: Period | null) =>
  period ? `${formatDay(period.start)} ~ ${formatDay(period.end)}` : '';

// 면접 시간 (오프셋 포함 시각) → 'M/D (요일) HH:mm ~ HH:mm'
export const formatSlot = (startAt: string, durationMin: number) => {
  const start = new Date(startAt);
  const end = new Date(start.getTime() + durationMin * 60 * 1000);
  const time = (date: Date) =>
    `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  return `${start.getMonth() + 1}/${start.getDate()} (${WEEKDAYS[start.getDay()]}) ${time(start)} ~ ${time(end)}`;
};

// 오늘(이 기기 기준)부터 마감일까지 남은 날
export const daysUntil = (value: string) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(`${value}T00:00:00`);
  return Math.round(
    (target.getTime() - today.getTime()) / (24 * 60 * 60 * 1000),
  );
};

// 오늘 날짜 'YYYY-MM-DD' (이 기기 기준)
export const todayString = () => {
  const today = new Date();
  return `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
};
