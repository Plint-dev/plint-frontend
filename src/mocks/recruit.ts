import { JOB } from '@/types/code';

import type { Job } from '@/types/code';

// TODO: 팀원 모집 API 연결 후 조회 값으로 교체

export type ProjectPhase = 'PLANNING' | 'DEVELOPING' | 'LAUNCHING';
export type WorkType = 'ONLINE' | 'OFFLINE' | 'HYBRID';
// 지원 양식 항목: 필수 · 선택 · 없음
export type FormRequirement = 'REQUIRED' | 'OPTIONAL' | 'NONE';
// 지원 → 서류 통과 → 면접 → 합격 (불합격은 어느 단계에서나)
export type ApplicantStage =
  'APPLIED' | 'SCREENED' | 'INTERVIEW' | 'ACCEPTED' | 'REJECTED';

export interface RecruitRole {
  job: Job;
  count: number;
}

export interface RecruitPosting {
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
  portfolio: FormRequirement;
  github: FormRequirement;
  hasInterview: boolean;
  questions: string[];
  deadline: string;
  isOpen: boolean;
}

export interface ApplicantMemo {
  author: string;
  date: string;
  text: string;
}

export interface Applicant {
  id: number;
  name: string;
  email: string;
  job: Job;
  skills: string[];
  appliedAt: string;
  stage: ApplicantStage;
  // 면접 시간이 정해졌으면 'MM/DD HH:mm'
  interviewAt?: string;
  availability: string;
  interests: string;
  portfolio?: string;
  github?: string;
  isGithubVerified?: boolean;
  answers: { question: string; answer: string }[];
  memos: ApplicantMemo[];
}

export const MOCK_RECRUIT_TEAM = {
  teamName: '그로서리랩',
  projectName: '쇼핑몰 리뉴얼',
  // 면접에 같이 들어갈 수 있는 팀원
  members: ['한서윤', '정민호', '박도현', '오지수'],
  me: '한서윤',
};

// null이면 아직 공고가 없음 (17a)
export const MOCK_RECRUIT_POSTING: RecruitPosting | null = {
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
  portfolio: 'OPTIONAL',
  github: 'REQUIRED',
  hasInterview: true,
  questions: [
    '이 프로젝트에서 맡고 싶은 일은 무엇인가요?',
    '테스트를 설계해 본 경험을 알려 주세요.',
  ],
  deadline: '2026-10-24',
  isOpen: true,
};

export const MOCK_APPLICANTS: Applicant[] = [
  {
    id: 1,
    name: '윤채원',
    email: 'chaewon.yoon@example.com',
    job: JOB.QA,
    skills: ['테스트 설계', 'Postman', 'SQL'],
    appliedAt: '10/13',
    stage: 'APPLIED',
    availability: '주 12시간 · 평일 저녁',
    interests: '커머스',
    portfolio: 'notion.so/chaewon-qa',
    github: 'github.com/chaewon-y',
    isGithubVerified: true,
    answers: [
      {
        question: '이 프로젝트에서 맡고 싶은 일은 무엇인가요?',
        answer: '결제 흐름 테스트 시나리오를 만들고 싶어요.',
      },
      {
        question: '테스트를 설계해 본 경험을 알려 주세요.',
        answer: '동아리 예약 앱에서 API 테스트 40개를 작성했어요.',
      },
    ],
    memos: [
      {
        author: '정민호',
        date: '10/13',
        text: 'API 테스트 경험이 있어서 백엔드와 바로 맞출 수 있을 것 같아요.',
      },
      {
        author: '박도현',
        date: '10/13',
        text: '포트폴리오의 버그 보고서가 꼼꼼해요.',
      },
    ],
  },
  {
    id: 2,
    name: '서은나',
    email: 'eunna.seo@example.com',
    job: JOB.QA,
    skills: ['Selenium', 'Jira'],
    appliedAt: '10/14',
    stage: 'APPLIED',
    availability: '주 8시간 · 주말',
    interests: '교육',
    github: 'github.com/eunna-seo',
    isGithubVerified: false,
    answers: [
      {
        question: '이 프로젝트에서 맡고 싶은 일은 무엇인가요?',
        answer: '회귀 테스트 자동화를 맡고 싶어요.',
      },
      {
        question: '테스트를 설계해 본 경험을 알려 주세요.',
        answer: '수업 프로젝트에서 Selenium으로 화면 테스트를 만들었어요.',
      },
    ],
    memos: [],
  },
  {
    id: 3,
    name: '임도윤',
    email: 'doyun.lim@example.com',
    job: JOB.QA,
    skills: ['테스트 설계', 'Postman', 'SQL'],
    appliedAt: '10/12',
    stage: 'SCREENED',
    availability: '주 12시간 · 평일 저녁, 주말',
    interests: '커머스, 핀테크',
    portfolio: 'notion.so/doyun-qa',
    github: 'github.com/doyun-lim',
    isGithubVerified: false,
    answers: [],
    memos: [],
  },
  {
    id: 4,
    name: '한지민',
    email: 'jimin.han@example.com',
    job: JOB.QA,
    skills: ['Cypress'],
    appliedAt: '10/11',
    stage: 'INTERVIEW',
    interviewAt: '10/17 11:00',
    availability: '주 10시간',
    interests: '커머스',
    github: 'github.com/jimin-h',
    isGithubVerified: true,
    answers: [],
    memos: [],
  },
  {
    id: 5,
    name: '최다은',
    email: 'daeun.choi@example.com',
    job: JOB.QA,
    skills: ['수동 테스트'],
    appliedAt: '10/10',
    stage: 'REJECTED',
    availability: '주 6시간',
    interests: '헬스케어',
    answers: [],
    memos: [],
  },
];
