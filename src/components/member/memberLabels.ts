import { FIELD_LABEL, JOB_LABEL } from '@/types/code';

import type { TeamRole } from '@/features/team/types';
import type { Field, Job } from '@/types/code';

// 일반 멤버는 권한 칸을 비움 (역할 이름을 따로 붙이지 않음)
export const ROLE_LABEL: Record<TeamRole, string> = {
  OWNER: '대표 관리자',
  ADMIN: '관리자',
  PROPOSER: '',
};

// 초대 링크 · 메일 유효 기간 (서버와 같음)
export const INVITE_VALID_DAYS = 3;

export const LAST_ADMIN_REASON =
  '기획·개발 직무에는 최소 1명 이상의 관리자가 존재해야 합니다.';

export const JOB_OPTIONS = (Object.keys(JOB_LABEL) as Job[]).map((value) => ({
  value,
  label: JOB_LABEL[value],
}));

export const FIELD_OPTIONS = (Object.keys(FIELD_LABEL) as Field[]).map(
  (value) => ({ value, label: FIELD_LABEL[value] }),
);

export const jobsLabel = (jobs: Job[]) =>
  jobs.map((job) => JOB_LABEL[job]).join(', ');
