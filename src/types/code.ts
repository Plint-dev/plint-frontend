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
