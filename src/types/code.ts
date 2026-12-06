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

// 의견을 주는 분야 (백엔드 Field). 한 멤버가 여러 개 가질 수 있음
export const FIELD = {
  POLICY: 'POLICY',
  UX: 'UX',
  TECH: 'TECH',
} as const;

export type Field = (typeof FIELD)[keyof typeof FIELD];

export const FIELD_LABEL: Record<Field, string> = {
  POLICY: '정책',
  UX: '화면·UX',
  TECH: '기술',
};

// 가입 · 로그인 · 메일 인증 뒤 이동할 화면 (백엔드 NextStep)
export const NEXT_STEP = {
  VERIFY_EMAIL: 'VERIFY_EMAIL',
  HOME: 'HOME',
  WAITING_INVITE: 'WAITING_INVITE',
  ONBOARDING: 'ONBOARDING',
} as const;

export type NextStep = (typeof NEXT_STEP)[keyof typeof NEXT_STEP];

// 사이드바 메뉴 (백엔드 Menu). GET /me가 직무로 계산해서 내려줌
export const MENU = {
  HOME: 'HOME',
  DOCUMENT: 'DOCUMENT',
  REQUIREMENT: 'REQUIREMENT',
  ISSUE: 'ISSUE',
  TASK: 'TASK',
  SCHEDULE: 'SCHEDULE',
  FEEDBACK: 'FEEDBACK',
  TEAM_RULE: 'TEAM_RULE',
  MEMBER: 'MEMBER',
} as const;

export type Menu = (typeof MENU)[keyof typeof MENU];

// Figma 링크 종류 (링크 주소로 서버가 정함: /design · /proto · /board)
export const FIGMA_KIND = {
  DESIGN: 'DESIGN',
  PROTOTYPE: 'PROTOTYPE',
  FIGJAM: 'FIGJAM',
} as const;

export type FigmaKind = (typeof FIGMA_KIND)[keyof typeof FIGMA_KIND];
