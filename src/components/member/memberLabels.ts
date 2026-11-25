import { FIELD_LABEL, JOB_LABEL } from '@/types/code';

import type { TeamRole } from '@/features/team/types';
import type { Field, Job } from '@/types/code';

// 일반 멤버는 권한 칸을 비움 (역할 이름을 따로 붙이지 않음)
export const ROLE_LABEL: Record<TeamRole, string> = {
  OWNER: '대표 관리자',
  ADMIN: '관리자',
  PROPOSER: '',
};

// 멤버 표 권한 필터 (일반 멤버는 '멤버'로 고름)
export const ROLE_FILTER_OPTIONS: { value: TeamRole; label: string }[] = [
  { value: 'OWNER', label: ROLE_LABEL.OWNER },
  { value: 'ADMIN', label: ROLE_LABEL.ADMIN },
  { value: 'PROPOSER', label: '멤버' },
];

// 초대 창 이메일 칸 오류 (화면 검사 · 서버 응답 같은 문구)
export const INVITE_EMAIL_ERROR = {
  INVALID: '올바른 이메일 주소를 입력해 주세요.',
  REQUIRED: '초대할 사람의 이메일을 입력해 주세요.',
  domainMismatch: (domain: string) =>
    `팀 도메인(@${domain}) 메일만 초대할 수 있어요.`,
  ALREADY_MEMBER: '이미 팀 멤버로 등록되어 있는 이메일입니다.',
  PENDING: '이미 초대가 진행 중인 이메일입니다. 초대 중 표를 확인해 주세요.',
};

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

// 표의 분야 칸 (직무 칸과 같은 글자 모양, 정해진 순서로). 없으면 빈 글자
export const fieldsLabel = (fields: Field[]) =>
  FIELD_OPTIONS.filter((option) => fields.includes(option.value))
    .map((option) => option.label)
    .join(', ');
