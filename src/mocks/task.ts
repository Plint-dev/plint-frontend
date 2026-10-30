// TODO: 태스크 API(TSK-01 ~ TSK-17) 연결 후 서버 값으로 교체 (번호는 서버 label 그대로)
// 태스크는 개발 직무 전용: 담당 · 역할은 프론트엔드 · 백엔드만

import { JOB } from '@/types/code';

import type { Job } from '@/types/code';

export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'DONE' | 'CANCELED';

// 갱신안 적용 뒤 제목 옆 표시: 바뀜 · 새로 추가
export type TaskMark = 'CHANGED' | 'NEW';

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

// 기획서가 없으면 10a, 태스크를 아직 안 만들었으면 10b
export const MOCK_TASK_HAS_DOCUMENT = true;
export const MOCK_TASKS_GENERATED = true;

// GitHub 저장소를 연결하지 않았으면 false (11e)
export const MOCK_GITHUB_CONNECTED = true;

// TODO: authStore 연결 후 로그인 사용자로 교체 (시안 기준 박도현)
export const MOCK_TASK_VIEWER = '박도현';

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

// 갱신안을 적용한 뒤 목록 (10m)
// TODO: 갱신안 적용 API(TSK-10) 연결 후 다시 받은 목록으로 교체
const AFTER_UPDATE: TaskGroup[] = [
  BEFORE_UPDATE[0],
  {
    requirement: BEFORE_UPDATE[1].requirement,
    tasks: [
      {
        ...BEFORE_UPDATE[1].tasks[0],
        title: '결제 시 2단계 인증 화면',
        isBlocked: false,
        mark: 'CHANGED',
      },
      { ...BEFORE_UPDATE[1].tasks[1], status: 'CANCELED', isBlocked: false },
      {
        id: 21,
        label: 'T-21',
        title: '결제 시 2단계 인증 API',
        status: 'TODO',
        isBlocked: false,
        mark: 'NEW',
        assignee: '김태오',
        role: JOB.BACKEND,
        period: '10/27 ~ 10/31',
        children: [],
      },
    ],
  },
  {
    requirement: BEFORE_UPDATE[2].requirement,
    tasks: [
      {
        id: 22,
        label: 'T-22',
        title: '결제 실패 화면',
        status: 'TODO',
        isBlocked: false,
        mark: 'NEW',
        assignee: '최유나',
        role: JOB.FRONTEND,
        period: '11/6 ~ 11/8',
        children: [],
      },
      {
        id: 23,
        label: 'T-23',
        title: '결제 재시도 API',
        status: 'TODO',
        isBlocked: false,
        mark: 'NEW',
        assignee: '정민호',
        role: JOB.BACKEND,
        period: '11/3 ~ 11/7',
        children: [],
      },
    ],
  },
];

export const MOCK_UNLINKED_PRS: UnlinkedPullRequest[] = [
  { number: 41, title: 'fix payment retry' },
];

export interface TaskUpdateSummary {
  version: string;
  counts: { add: number; modify: number; delete: number };
}

// 화면 사이에서 이어지는 목업 상태 (갱신안 적용 · 실행 취소 · 새 태스크)
export const MOCK_TASK_STATE: {
  groups: TaskGroup[];
  pendingUpdate: TaskUpdateSummary | null;
  // 갱신안에서 뺀 항목 안내 (10m)
  skipped: { count: number; text: string } | null;
  // 적용 직후 5초 동안만 있음
  undo?: () => void;
} = {
  groups: BEFORE_UPDATE,
  pendingUpdate: { version: 'v2.1', counts: { add: 4, modify: 2, delete: 1 } },
  skipped: null,
};

// 새로 만든 태스크가 상세 · 다른 화면에서도 보이게 같은 목업에 넣음
export const setMockTaskGroups = (groups: TaskGroup[]) => {
  MOCK_TASK_STATE.groups = groups;
};

export const applyMockTaskUpdate = (
  skipped: { count: number; text: string } | null,
) => {
  const before = { ...MOCK_TASK_STATE, undo: undefined };
  MOCK_TASK_STATE.groups = AFTER_UPDATE;
  MOCK_TASK_STATE.pendingUpdate = null;
  MOCK_TASK_STATE.skipped = skipped;
  MOCK_TASK_STATE.undo = () => Object.assign(MOCK_TASK_STATE, before);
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

export type ReviewKind =
  'IN_PROGRESS' | 'DONE_IMPACT' | 'NO_ASSIGNEE' | 'SCHEDULE_CONFLICT';

export interface UpdateReviewItem {
  id: number;
  kind: ReviewKind;
  taskLabel: string;
  title: string;
  // 카드 제목 뒤에 붙는 설명 (예: 박도현 님이 진행 중이에요)
  summary: string;
  description?: string;
  assignee?: string;
  // 일정 겹침: 날짜 축 · 기존 · 새 작업 · 미룬 뒤 (축의 칸 번호, 끝 포함)
  schedule?: {
    days: string[];
    existing: { label: string; from: number; to: number };
    proposed: { from: number; to: number };
    postponed: { from: number; to: number; text: string };
  };
}

export type AutoChange = 'ADD' | 'MODIFY' | 'DELETE';

export interface UpdateAutoGroup {
  requirement: string;
  items: {
    id: number;
    change: AutoChange;
    taskLabel: string;
    before?: string;
    after: string;
    // 적용하면 알림을 받는 담당자
    assignee: string;
  }[];
}

// 담당자 후보 (TSK-09, 최대 3명)
export const MOCK_ASSIGNEE_CANDIDATES = ['김태오', '정민호'];

// TODO: 갱신안 상세 API(TSK-07) 연결
export const MOCK_UPDATE_REVIEW: UpdateReviewItem[] = [
  {
    id: 501,
    kind: 'IN_PROGRESS',
    taskLabel: 'T-08',
    title: '가입 폼 UI',
    summary: '박도현 님이 진행 중이에요',
    assignee: '박도현',
  },
  {
    id: 502,
    kind: 'DONE_IMPACT',
    taskLabel: 'T-06',
    title: '가입 화면 퍼블리싱',
    summary: '완료한 태스크예요',
    description: '연결된 요구사항(R-03)이 바뀌었어요.',
    assignee: '최유나',
  },
  {
    id: 503,
    kind: 'NO_ASSIGNEE',
    taskLabel: 'T-21',
    title: '결제 시 2단계 인증 API',
    summary: '백엔드 · 10/27 ~ 10/31',
  },
  {
    id: 504,
    kind: 'SCHEDULE_CONFLICT',
    taskLabel: 'T-22',
    title: '결제 실패 화면',
    summary: '최유나 님의 T-18과 겹쳐요',
    description: '같은 담당자의 일정이 11/3 ~ 11/5에 겹쳐요.',
    assignee: '최유나',
    schedule: {
      days: ['11/1', '11/3', '11/5', '11/7', '11/9'],
      existing: { label: 'T-18', from: 1, to: 2 },
      proposed: { from: 2, to: 2 },
      postponed: { from: 3, to: 3, text: '11/6 ~ 11/8' },
    },
  },
];

export const MOCK_UPDATE_AUTO: UpdateAutoGroup[] = [
  {
    requirement: 'R-07 2단계 인증',
    items: [
      {
        id: 510,
        change: 'MODIFY',
        taskLabel: 'T-12',
        before: '가입 2단계 인증 화면',
        after: '결제 시 2단계 인증 화면',
        assignee: '박도현',
      },
      {
        id: 511,
        change: 'DELETE',
        taskLabel: 'T-13',
        after: '가입 SMS 인증 API',
        assignee: '정민호',
      },
    ],
  },
  {
    requirement: 'R-43 결제 실패 처리',
    items: [
      {
        id: 512,
        change: 'ADD',
        taskLabel: 'T-23',
        after: '결제 재시도 API',
        assignee: '정민호',
      },
    ],
  },
  {
    requirement: 'R-44 주문 상태 알림',
    items: [
      {
        id: 513,
        change: 'ADD',
        taskLabel: 'T-24',
        after: '주문 상태 알림 API',
        assignee: '정민호',
      },
    ],
  },
];
