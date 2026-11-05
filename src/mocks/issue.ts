// TODO: 이슈 API(ISS-01 ~ ISS-12) 연결 후 서버 값으로 교체 (번호는 서버 label 그대로)

import { MOCK_REQUIREMENTS } from '@/mocks/requirement';
import { JOB } from '@/types/code';

import type { ConflictType } from '@/mocks/review';
import type { Job } from '@/types/code';

export type IssueType = 'PLANNING' | 'POLICY' | 'DESIGN' | 'DEV' | 'QA';

export type IssueSeverity = 'HIGH' | 'MEDIUM' | 'LOW';

// 결정 대기 = DISCUSSION · REQUESTING · HELD
export type IssueStatus =
  'DISCUSSION' | 'REQUESTING' | 'HELD' | 'APPROVED' | 'REJECTED';

export type IssueSource = 'AI' | 'FEEDBACK' | 'MANUAL';

export type DecisionResult = 'APPROVED' | 'REJECTED' | 'HELD';

export interface IssueMember {
  userId: number;
  name: string;
  jobs: Job[];
}

export interface IssueListItem {
  id: number;
  label: string;
  title: string;
  // 올릴 때 쓴 설명. 상세의 쟁점에 보임
  description?: string;
  issueType: IssueType;
  // 직접 올린 이슈는 유형이 없을 수 있음
  detectType?: ConflictType;
  severity: IssueSeverity;
  status: IssueStatus;
  source: IssueSource;
  assignee: string;
  // AI · 피드백이면 비움 (요청자 칸에 출처 표시)
  requester?: string;
  // 결정 기한까지 남은 날. 0이면 오늘, 음수면 지남. 없으면 기한 미정
  dDay?: number;
  requirementLabels: string[];
  // 나에게 의견 요청이 온 이슈 (받은 요청 탭)
  isRequestedToMe: boolean;
}

export interface IssueOpinion {
  id: number;
  name: string;
  jobs: Job[];
  date: string;
  body: string;
  // 본인이 쓴 의견이면 결정 전까지 수정 가능
  isMine: boolean;
}

export interface IssueOption {
  key: string;
  title: string;
  pros: string;
  cons: string;
}

export interface IssueDetail extends IssueListItem {
  summary: string;
  requirements: { label: string; text: string }[];
  options: IssueOption[];
  opinions: IssueOpinion[];
  requestedOpinionCount: number;
  deadline?: string;
  blockedTasks: string[];
  // 나에게 온 의견 요청 (요청자 · 기한 · 질문)
  myRequest?: { requester: string; deadline: string; content: string };
}

// 오늘 날짜 (기한 계산 기준). 시안 기준 10/14
export const MOCK_TODAY = new Date(2026, 9, 14);

export const MOCK_ME: IssueMember = {
  userId: 1,
  name: '한서윤',
  jobs: [JOB.PLANNER],
};

// 팀원 (나 제외)
export const MOCK_ISSUE_MEMBERS: IssueMember[] = [
  { userId: 2, name: '박도현', jobs: [JOB.FRONTEND] },
  { userId: 3, name: '김하늘', jobs: [JOB.QA] },
  { userId: 4, name: '최유나', jobs: [JOB.FRONTEND] },
  { userId: 5, name: '오지수', jobs: [JOB.DESIGN] },
  { userId: 6, name: '정민호', jobs: [JOB.BACKEND] },
];

// 의견 요청 추천 (이슈와 같은 분야 팀원, ISS-06)
export const MOCK_RECOMMENDED_MEMBER_IDS = [2, 3];

const DECIDED_TITLES = [
  '쿠폰 중복 사용 여부가 정해지지 않았어요',
  '배송지 최대 개수가 적혀 있지 않아요',
  '탈퇴 후 재가입 제한이 팀 규칙과 달라요',
  '주문 취소 가능 시간이 애매해요',
  '리뷰 사진 개수 제한이 서로 달라요',
  '장바구니 보관 기간이 정해지지 않았어요',
  '배송 조회 화면 진입 경로가 빠졌어요',
  '포인트 소멸 안내 시점이 애매해요',
  '찜 목록 공유 방식이 서로 달라요',
];

const DECIDED_ISSUES: IssueListItem[] = DECIDED_TITLES.map((title, index) => ({
  id: 20 + index,
  label: `I-${String(20 + index).padStart(2, '0')}`,
  title,
  issueType: index % 2 === 0 ? 'POLICY' : 'PLANNING',
  detectType: 'AMBIGUOUS',
  severity: 'LOW',
  status: index % 3 === 2 ? 'REJECTED' : 'APPROVED',
  source: 'AI',
  assignee: '한서윤',
  requirementLabels: [],
  isRequestedToMe: false,
}));

export const MOCK_ISSUES: IssueListItem[] = [
  {
    id: 5,
    label: 'I-05',
    title: '가입 30초 이내 ↔ 2단계 인증 필수',
    issueType: 'POLICY',
    detectType: 'CONTRADICTION',
    severity: 'HIGH',
    status: 'DISCUSSION',
    source: 'AI',
    assignee: '한서윤',
    dDay: 0,
    requirementLabels: ['R-03', 'R-07'],
    isRequestedToMe: false,
  },
  {
    id: 6,
    label: 'I-06',
    title: '결제 실패 처리가 빠졌어요',
    issueType: 'DEV',
    detectType: 'MISSING',
    severity: 'HIGH',
    status: 'REQUESTING',
    source: 'AI',
    assignee: '정민호',
    dDay: 2,
    requirementLabels: ['R-43'],
    isRequestedToMe: false,
  },
  {
    id: 7,
    label: 'I-07',
    title: '"적절한 시점"이 언제인지 정해지지 않았어요',
    issueType: 'PLANNING',
    detectType: 'AMBIGUOUS',
    severity: 'LOW',
    status: 'REQUESTING',
    source: 'MANUAL',
    assignee: '한서윤',
    requester: '한서윤',
    dDay: 5,
    requirementLabels: ['R-09'],
    isRequestedToMe: true,
  },
  {
    id: 8,
    label: 'I-08',
    title: '마케팅 동의를 필수 동의와 함께 받아요',
    issueType: 'POLICY',
    detectType: 'LEGAL',
    severity: 'HIGH',
    status: 'HELD',
    source: 'AI',
    assignee: '한서윤',
    requirementLabels: ['R-15'],
    isRequestedToMe: false,
  },
  {
    id: 10,
    label: 'I-10',
    title: '비밀번호 재설정 메일 유효 시간이 없어요',
    issueType: 'POLICY',
    detectType: 'MISSING',
    severity: 'MEDIUM',
    status: 'APPROVED',
    source: 'FEEDBACK',
    assignee: '한서윤',
    requirementLabels: [],
    isRequestedToMe: false,
  },
  ...DECIDED_ISSUES,
];

const MOCK_ISSUE_DETAILS: Record<
  number,
  Omit<IssueDetail, keyof IssueListItem>
> = {
  5: {
    summary:
      '가입을 빠르게 끝내는 것과 2단계 인증 필수가 함께 성립하기 어려워요.',
    requirements: [
      { label: 'R-03', text: '회원가입은 30초 이내에 완료할 수 있어야 한다.' },
      { label: 'R-07', text: '가입 시 2단계 인증을 필수로 한다.' },
    ],
    options: [
      {
        key: 'A',
        title: '가입 때 2단계 인증 유지, 목표를 60초로',
        pros: '보안 수준 유지',
        cons: '가입 이탈이 늘 수 있어요',
      },
      {
        key: 'B',
        title: '2단계 인증은 결제할 때만',
        pros: '가입이 빨라져요',
        cons: '결제 흐름이 한 단계 늘어요',
      },
    ],
    opinions: [
      {
        id: 9,
        name: '오지수',
        jobs: [JOB.DESIGN],
        date: '10/13',
        body: 'SMS 입력 화면만으로 15초가 걸려요. 30초 안에 가입을 끝내기 어려워요.',
        isMine: false,
      },
      {
        id: 10,
        name: '정민호',
        jobs: [JOB.BACKEND],
        date: '10/13',
        body: 'SMS 업체 계약에 1주가 걸려요. 1차 오픈 일정이 빠듯해요.',
        isMine: false,
      },
    ],
    requestedOpinionCount: 2,
    deadline: '10/14',
    blockedTasks: ['T-08', 'T-12', 'T-13'],
    // 관리자가 아닌 화면(09h)에서 보이는 요청
    myRequest: {
      requester: '한서윤',
      deadline: '10/14',
      content:
        '결제할 때만 2단계 인증을 받으면 결제 화면이 몇 단계 늘어나요? 이탈이 걱정되는 부분도 알려 주세요.',
    },
  },
  6: {
    summary:
      '결제가 실패했을 때 사유 안내와 다시 시도 방법이 정해지지 않았어요.',
    requirements: [
      {
        label: 'R-43',
        text: '결제 실패 시 사유를 보여 주고 다시 시도할 수 있게 한다.',
      },
    ],
    options: [
      {
        key: 'A',
        title: '실패 사유별 안내 문구 + 다시 시도 3회',
        pros: '사용자가 원인을 알 수 있어요',
        cons: '사유별 문구를 정해야 해요',
      },
      {
        key: 'B',
        title: '공통 안내 문구 + 다시 시도 제한 없음',
        pros: '빨리 만들 수 있어요',
        cons: '같은 실패가 반복될 수 있어요',
      },
    ],
    opinions: [],
    requestedOpinionCount: 1,
    deadline: '10/16',
    blockedTasks: ['T-15'],
  },
  7: {
    summary: '"적절한 시점"이 주문 직후인지, 배송 시작 때인지 알 수 없어요.',
    requirements: [
      { label: 'R-09', text: '적절한 시점에 주문 알림을 보낸다.' },
    ],
    options: [
      {
        key: 'A',
        title: '주문 완료 · 배송 시작 · 배송 완료 때 보내기',
        pros: '사용자가 흐름을 놓치지 않아요',
        cons: '알림이 많다고 느낄 수 있어요',
      },
      {
        key: 'B',
        title: '주문 완료 때만 보내기',
        pros: '알림 피로가 적어요',
        cons: '배송 문의가 늘 수 있어요',
      },
    ],
    opinions: [],
    requestedOpinionCount: 2,
    deadline: '10/19',
    blockedTasks: [],
    myRequest: {
      requester: '한서윤',
      deadline: '10/19',
      content: '"적절한 시점"에 이메일 알림도 꼭 보내야 할까요?',
    },
  },
  8: {
    summary: '마케팅 수신 동의를 필수 약관과 묶으면 법 위반 위험이 있어요.',
    requirements: [
      { label: 'R-15', text: '마케팅 수신 동의는 필수 약관과 함께 받는다.' },
    ],
    options: [
      {
        key: 'A',
        title: '마케팅 동의를 선택 항목으로 분리',
        pros: '법 위반 위험이 없어요',
        cons: '동의율이 낮아질 수 있어요',
      },
    ],
    opinions: [],
    requestedOpinionCount: 0,
    blockedTasks: [],
  },
};

// 목록에서 새로 올린 이슈도 상세에서 찾을 수 있게 같은 목업에 넣음
export const addMockIssue = (issue: IssueListItem) => {
  MOCK_ISSUES.unshift(issue);
};

// 상세 목업이 없는 이슈는 목록 값으로 채움
export const getMockIssueDetail = (id: number): IssueDetail | undefined => {
  const item = MOCK_ISSUES.find((issue) => issue.id === id);
  if (!item) return undefined;
  return {
    ...item,
    ...(MOCK_ISSUE_DETAILS[id] ?? {
      summary: item.description || item.title,
      // 이슈를 올릴 때 고른 요구사항은 요구사항 목업에서 문장을 찾아 채움
      requirements: item.requirementLabels.map((label) => ({
        label,
        text:
          MOCK_REQUIREMENTS.find((requirement) => requirement.label === label)
            ?.text ?? '',
      })),
      options: [],
      opinions: [],
      requestedOpinionCount: 0,
      blockedTasks: [],
    }),
  };
};
