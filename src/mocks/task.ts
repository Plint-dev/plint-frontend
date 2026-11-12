// TODO: 태스크 API(TSK-01 ~ TSK-17) 연결 후 서버 값으로 교체 (번호는 서버 label 그대로)
// 태스크는 개발 직무 전용: 담당 · 역할은 프론트엔드 · 백엔드만

import { JOB } from '@/types/code';

import type { TaskMark, TaskStatus } from '@/features/task/types';
import type { Job } from '@/types/code';

export type { TaskMark, TaskStatus };

export interface TaskChild {
  id: number;
  label: string;
  title: string;
  status: TaskStatus;
  assignee: string;
  role: Job;
  period: string;
  // 연결 요구사항에 결정 대기 이슈가 있으면 막힘
  isBlocked?: boolean;
}

export interface Task extends TaskChild {
  isBlocked: boolean;
  mark?: TaskMark;
  children: TaskChild[];
}

export interface TaskGroup {
  requirement: { label: string; text: string };
  tasks: Task[];
}

export interface TaskMember {
  userId: number;
  name: string;
  jobs: Job[];
}

export interface UnlinkedPullRequest {
  number: number;
  title: string;
}

// GitHub 저장소를 연결하지 않았으면 false (11e)
export const MOCK_GITHUB_CONNECTED = true;

export const MOCK_TASK_MEMBERS: TaskMember[] = [
  { userId: 2, name: '박도현', jobs: [JOB.FRONTEND] },
  { userId: 6, name: '정민호', jobs: [JOB.BACKEND] },
  { userId: 8, name: '최유나', jobs: [JOB.FRONTEND] },
  { userId: 7, name: '김태오', jobs: [JOB.FRONTEND, JOB.BACKEND] },
];

const BEFORE_UPDATE: TaskGroup[] = [
  {
    requirement: {
      label: 'R-03',
      text: '회원가입은 30초 이내에 완료할 수 있어야 한다.',
    },
    tasks: [
      {
        id: 6,
        label: 'T-06',
        title: '가입 화면 퍼블리싱',
        status: 'DONE',
        isBlocked: false,
        assignee: '최유나',
        role: JOB.FRONTEND,
        period: '10/13 ~ 10/17',
        children: [],
      },
      {
        id: 8,
        label: 'T-08',
        title: '가입 폼 UI',
        status: 'IN_PROGRESS',
        isBlocked: false,
        assignee: '박도현',
        role: JOB.FRONTEND,
        period: '10/20 ~ 10/24',
        children: [
          {
            id: 81,
            label: 'T-08-1',
            title: '입력값 검사',
            status: 'TODO',
            assignee: '박도현',
            role: JOB.FRONTEND,
            period: '10/22 ~ 10/24',
          },
        ],
      },
      {
        id: 9,
        label: 'T-09',
        title: '가입 API',
        status: 'IN_PROGRESS',
        isBlocked: false,
        assignee: '정민호',
        role: JOB.BACKEND,
        period: '10/20 ~ 10/24',
        children: [],
      },
    ],
  },
  {
    requirement: { label: 'R-07', text: '2단계 인증은 결제할 때만 요구한다.' },
    tasks: [
      {
        id: 12,
        label: 'T-12',
        title: '가입 2단계 인증 화면',
        status: 'TODO',
        isBlocked: true,
        assignee: '박도현',
        role: JOB.FRONTEND,
        period: '10/27 ~ 10/31',
        children: [],
      },
      {
        id: 13,
        label: 'T-13',
        title: '가입 SMS 인증 API',
        status: 'TODO',
        isBlocked: true,
        assignee: '정민호',
        role: JOB.BACKEND,
        period: '10/27 ~ 10/31',
        children: [],
      },
    ],
  },
  {
    requirement: {
      label: 'R-43',
      text: '결제 실패 시 사유를 보여 주고 다시 시도할 수 있게 한다.',
    },
    tasks: [],
  },
];

export const MOCK_UNLINKED_PRS: UnlinkedPullRequest[] = [
  { number: 41, title: 'fix payment retry' },
];

// 상세 화면이 쓰는 태스크 목업
// TODO: #54 태스크 상세 API(TSK-04) 연결 후 삭제
export const MOCK_TASK_STATE: { groups: TaskGroup[] } = {
  groups: BEFORE_UPDATE,
};

export interface TaskPullRequest {
  number: number;
  title: string;
  state: 'MERGED' | 'OPEN';
  author: string;
  date: string;
  review?: string;
  isCheckPassed: boolean;
  commits: { message: string; time: string }[];
}

export interface TaskDetail {
  isChangedByDecision: boolean;
  requirement?: { label: string; text: string };
  decision?: { label: string; title: string };
  parent?: string;
  branch: string;
  pullRequests: TaskPullRequest[];
}

const T08_DETAIL: TaskDetail = {
  isChangedByDecision: true,
  requirement: {
    label: 'R-03',
    text: '회원가입은 30초 이내에 완료할 수 있어야 한다.',
  },
  decision: { label: 'I-04', title: '2단계 인증은 결제할 때만' },
  branch: 'feature/T-08-signup-form',
  pullRequests: [
    {
      number: 38,
      title: 'T-08 가입 폼 레이아웃',
      state: 'MERGED',
      author: '박도현',
      date: '10/22',
      review: '정민호',
      isCheckPassed: true,
      commits: [
        { message: 'T-08 이메일 형식 검사 추가', time: '10/22 16:40' },
        { message: 'T-08 가입 폼 필드 순서 변경', time: '10/22 11:05' },
        { message: 'T-08 가입 폼 레이아웃', time: '10/21 18:20' },
      ],
    },
    {
      number: 40,
      title: 'T-08 입력값 검사 추가',
      state: 'MERGED',
      author: '박도현',
      date: '10/23',
      review: '정민호',
      isCheckPassed: true,
      commits: [
        { message: 'T-08 비밀번호 규칙 검사', time: '10/23 15:10' },
        { message: 'T-08 전화번호 형식 검사', time: '10/23 13:42' },
        { message: 'T-08 입력값 검사 추가', time: '10/23 10:05' },
      ],
    },
  ],
};

// 상세 목업이 없는 태스크는 연결 요구사항 · 브랜치만 채움
export const getMockTaskDetail = (id: number) => {
  for (const group of MOCK_TASK_STATE.groups) {
    for (const task of group.tasks) {
      const parentLabel = `${task.label} ${task.title}`;
      if (task.id === id) {
        return {
          task,
          detail:
            id === 8
              ? T08_DETAIL
              : {
                  isChangedByDecision: false,
                  requirement: group.requirement,
                  branch: `feature/${task.label}`,
                  pullRequests: [],
                },
        };
      }
      const child = task.children.find((item) => item.id === id);
      if (child) {
        const childTask: Task = {
          ...child,
          isBlocked: child.isBlocked ?? false,
          children: [],
        };
        const childDetail: TaskDetail = {
          isChangedByDecision: false,
          requirement: group.requirement,
          parent: parentLabel,
          branch: `feature/${child.label}`,
          pullRequests: [],
        };
        return { task: childTask, detail: childDetail };
      }
    }
  }
  return undefined;
};
