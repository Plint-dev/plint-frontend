import { JOB } from '@/types/code';

import type {
  ApplicantStage,
  FormRequirement,
  ProjectPhase,
  RecruitRole,
  WorkType,
} from '@/mocks/recruit';
import type { Job } from '@/types/code';

// TODO: 팀 찾기 API 연결 후 조회 값으로 교체

export interface SeekerProfile {
  name: string;
  email: string;
  isEmailVerified: boolean;
  jobs: Job[];
  skills: string[];
  availability: string;
  workType: WorkType;
  interests: string[];
  portfolio: string;
  github: string;
  isGithubConnected: boolean;
}

export interface TeamPost {
  id: number;
  teamName: string;
  projectName: string;
  roles: RecruitRole[];
  intro: string;
  phase: ProjectPhase;
  period: string;
  weeklyHours: string;
  workType: WorkType;
  skills: string[];
  team: string;
  deadline: string;
  // 마감까지 남은 날 (3일 이하면 주황)
  daysLeft: number;
  // 내 프로필과 맞는 조건 (역할 · 기술 · 시간 · 근무 형태 중)
  matched: string[];
  portfolio: FormRequirement;
  github: FormRequirement;
  hasInterview: boolean;
  questions: string[];
  isApplied: boolean;
}

export type ApplicationStatus = ApplicantStage | 'CANCELED';

export interface MyApplication {
  id: number;
  postId: number;
  teamName: string;
  projectName: string;
  job: Job;
  status: ApplicationStatus;
  // 다음에 내가 할 일 (면접 시간 고르기 등)
  needsAction?: string;
  note: string;
}

export interface InterviewOption {
  id: number;
  label: string;
  time: string;
}

export const MATCH_TOTAL = 4;

export const MOCK_SEEKER_PROFILE: SeekerProfile = {
  name: '임도윤',
  email: 'doyun.lim@example.com',
  isEmailVerified: true,
  jobs: [JOB.QA],
  skills: ['테스트 설계', 'Postman', 'SQL'],
  availability: '주 12시간 · 평일 저녁, 주말',
  workType: 'ONLINE',
  interests: ['커머스', '핀테크'],
  portfolio: 'notion.so/doyun-qa',
  github: 'github.com/doyun-lim',
  isGithubConnected: false,
};

export const INTEREST_OPTIONS = ['커머스', '핀테크', '교육', '헬스케어'];

export const MOCK_TEAM_POSTS: TeamPost[] = [
  {
    id: 1,
    teamName: '그로서리랩',
    projectName: '쇼핑몰 리뉴얼',
    roles: [
      { job: JOB.QA, count: 1 },
      { job: JOB.BACKEND, count: 1 },
    ],
    intro:
      '동네 마트 온라인 주문을 더 빠르게 만드는 쇼핑몰 리뉴얼이에요. 기획서 검토를 마치고 개발을 시작하는 단계예요.',
    phase: 'PLANNING',
    period: '2026-10-20 ~ 2026-12-09',
    weeklyHours: '주 10시간',
    workType: 'ONLINE',
    skills: ['테스트 설계', 'Postman', 'Spring Boot', 'MySQL'],
    team: '6명 · 기획 1, 개발 4, 디자인 1',
    deadline: '10/24',
    daysLeft: 10,
    matched: [
      '역할: QA',
      '기술: 테스트 설계, Postman',
      '가능한 시간: 주 12시간',
      '근무 형태: 온라인',
    ],
    portfolio: 'OPTIONAL',
    github: 'REQUIRED',
    hasInterview: true,
    questions: [
      '이 프로젝트에서 맡고 싶은 일은 무엇인가요?',
      '테스트를 설계해 본 경험을 알려 주세요.',
    ],
    // 서류를 통과한 지원 내역이 있음 (MOCK_MY_APPLICATIONS id 1)
    isApplied: true,
  },
  {
    id: 2,
    teamName: '루트메이트',
    projectName: '러닝 기록 앱',
    roles: [
      { job: JOB.QA, count: 1 },
      { job: JOB.DESIGN, count: 1 },
    ],
    intro: '달린 기록을 친구와 나누는 러닝 앱이에요.',
    phase: 'DEVELOPING',
    period: '2026-10-15 ~ 2026-11-30',
    weeklyHours: '주 8시간',
    workType: 'ONLINE',
    skills: ['수동 테스트', 'Figma'],
    team: '4명 · 기획 1, 개발 2, 디자인 1',
    deadline: '10/16',
    daysLeft: 2,
    matched: ['역할: QA', '가능한 시간: 주 8시간', '근무 형태: 온라인'],
    portfolio: 'NONE',
    github: 'OPTIONAL',
    hasInterview: false,
    questions: [],
    isApplied: false,
  },
  {
    id: 3,
    teamName: '페이로그',
    projectName: '가계부 앱',
    roles: [{ job: JOB.QA, count: 1 }],
    intro: '카드 내역을 자동으로 정리해 주는 가계부 앱이에요.',
    phase: 'LAUNCHING',
    period: '2026-10-14 ~ 2026-11-15',
    weeklyHours: '주 15시간',
    workType: 'ONLINE',
    skills: ['테스트 설계', 'Appium'],
    team: '5명 · 기획 1, 개발 3, QA 1',
    deadline: '10/30',
    daysLeft: 16,
    matched: ['역할: QA', '기술: 테스트 설계', '근무 형태: 온라인'],
    portfolio: 'OPTIONAL',
    github: 'NONE',
    hasInterview: true,
    questions: [],
    isApplied: true,
  },
  {
    id: 4,
    teamName: '모아북',
    projectName: '독서 모임 예약',
    roles: [
      { job: JOB.QA, count: 1 },
      { job: JOB.FRONTEND, count: 1 },
    ],
    intro: '동네 독서 모임 자리를 예약하는 서비스예요.',
    phase: 'PLANNING',
    period: '2026-11-01 ~ 2026-12-20',
    weeklyHours: '주 6시간',
    workType: 'ONLINE',
    skills: ['Cypress'],
    team: '3명 · 기획 1, 개발 2',
    deadline: '11/5',
    daysLeft: 22,
    matched: ['역할: QA', '근무 형태: 온라인'],
    portfolio: 'OPTIONAL',
    // GitHub 필수 · 질문이 있는 지원서 (취소한 뒤 다시 지원할 수 있는 공고)
    github: 'REQUIRED',
    hasInterview: false,
    questions: [
      '이 프로젝트에서 맡고 싶은 일은 무엇인가요?',
      '예약 흐름을 테스트한다면 무엇부터 확인할지 알려 주세요.',
    ],
    isApplied: false,
  },
];

// 조건을 거르기 전 전체 공고 수 (목업은 더 불러오기가 없어서 목업 공고 수와 같음)
export const MOCK_TEAM_POST_TOTAL = MOCK_TEAM_POSTS.length;

export const MOCK_MY_APPLICATIONS: MyApplication[] = [
  {
    id: 1,
    postId: 1,
    teamName: '그로서리랩',
    projectName: '쇼핑몰 리뉴얼',
    job: JOB.QA,
    status: 'SCREENED',
    needsAction: '서류를 통과했어요. 10/15까지 면접 시간을 골라 주세요',
    note: '',
  },
  {
    id: 2,
    postId: 3,
    teamName: '페이로그',
    projectName: '가계부 앱',
    job: JOB.QA,
    status: 'APPLIED',
    note: '10/12 지원 · 팀이 서류를 보고 있어요',
  },
  {
    id: 3,
    postId: 2,
    teamName: '루트메이트',
    projectName: '러닝 기록 앱',
    job: JOB.QA,
    status: 'REJECTED',
    note: '10/10 결과 안내',
  },
  {
    id: 4,
    postId: 4,
    teamName: '모아북',
    projectName: '독서 모임 예약',
    job: JOB.QA,
    status: 'CANCELED',
    note: '10/9에 내가 취소했어요',
  },
];

export const MOCK_INTERVIEW_OPTIONS: InterviewOption[] = [
  { id: 1, label: '10/16 (금)', time: '15:00 ~ 15:30' },
  { id: 2, label: '10/17 (토)', time: '11:00 ~ 11:30' },
  { id: 3, label: '10/20 (화)', time: '19:00 ~ 19:30' },
];

export const MOCK_INTERVIEW_INFO = {
  method: '화상',
  duration: '30분',
  interviewers: '한서윤 (기획), 정민호 (백엔드)',
};
