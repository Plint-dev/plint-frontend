export const JOB = {
  PLANNER: 'PLANNER',
  FRONTEND: 'FRONTEND',
  BACKEND: 'BACKEND',
  DESIGN: 'DESIGN',
  QA: 'QA',
} as const;

export type Job = (typeof JOB)[keyof typeof JOB];

export const JOB_LABEL: Record<Job, string> = {
  PLANNER: '기획',
  FRONTEND: '프론트엔드',
  BACKEND: '백엔드',
  DESIGN: '디자인',
  QA: 'QA',
};

// 가입 · 로그인 · 메일 인증 뒤 이동할 화면 (백엔드 NextStep)
export const NEXT_STEP = {
  VERIFY_EMAIL: 'VERIFY_EMAIL',
  HOME: 'HOME',
  PENDING_APPROVAL: 'PENDING_APPROVAL',
  WAITING_INVITE: 'WAITING_INVITE',
  ONBOARDING: 'ONBOARDING',
} as const;

export type NextStep = (typeof NEXT_STEP)[keyof typeof NEXT_STEP];
