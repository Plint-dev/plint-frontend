import { FIELD_LABEL, JOB_LABEL } from '@/types/code';

import type { MemberRole } from '@/mocks/member';
import type { Field, Job } from '@/types/code';

// 일반 멤버는 권한 칸을 비움 (역할 이름을 따로 붙이지 않음)
export const ROLE_LABEL: Record<MemberRole, string> = {
  OWNER: '대표 관리자',
  ADMIN: '관리자',
  MEMBER: '',
};

export const JOB_OPTIONS = (Object.keys(JOB_LABEL) as Job[]).map((value) => ({
  value,
  label: JOB_LABEL[value],
}));

export const FIELD_OPTIONS = (Object.keys(FIELD_LABEL) as Field[]).map(
  (value) => ({ value, label: FIELD_LABEL[value] }),
);

export const jobsLabel = (jobs: Job[]) =>
  jobs.map((job) => JOB_LABEL[job]).join(', ');
