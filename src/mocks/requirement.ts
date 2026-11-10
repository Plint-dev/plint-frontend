// TODO: 이슈 올리기 요구사항 고르기(ISS-12, #46) · 태스크(#52) 연결 후 서버 값으로 교체 (요구사항 화면은 REQ-01~03 연결됨)

import type { ReviewField } from '@/mocks/review';

import type {
  RequirementChange,
  RequirementPriority,
} from '@/features/requirement/types';

export type { RequirementChange, RequirementPriority };

export interface Requirement {
  id: number;
  label: string;
  text: string;
  section: string;
  fields: ReviewField[];
  priority: RequirementPriority;
  // false면 AI 추천값 (표에서 회색 '· AI 추천')
  isPriorityConfirmed: boolean;
  issueCount: number;
  change?: RequirementChange;
  // 최근 변경순 정렬 기준 (클수록 최근)
  changedOrder: number;
  previous?: { version: string; text: string };
  decision?: { label: string; date: string; reason: string };
  source: string;
  changeNote: string;
}

export const MOCK_SECTIONS = [
  '2. 회원',
  '3. 알림',
  '4. 결제',
  '5. 상품',
  '6. 찜 목록',
  '7. 장바구니',
];

export const MOCK_REQUIREMENTS: Requirement[] = [
  {
    id: 7,
    label: 'R-07',
    text: '2단계 인증은 결제할 때만 요구한다.',
    section: '2. 회원',
    fields: ['POLICY', 'UX'],
    priority: 'MUST',
    isPriorityConfirmed: true,
    issueCount: 0,
    change: 'MODIFIED',
    changedOrder: 20,
    previous: { version: 'v2', text: '가입 시 2단계 인증을 필수로 한다.' },
    decision: {
      label: 'I-04',
      date: '10/15',
      reason: '가입 이탈을 줄이는 것이 1차 오픈 목표라서',
    },
    source: '2. 회원 · 둘째 문단 3번째 문장',
    changeNote: 'v2에서 수정',
  },
  {
    id: 43,
    label: 'R-43',
    text: '결제 실패 시 사유를 보여 주고 다시 시도할 수 있게 한다.',
    section: '4. 결제',
    fields: ['TECH'],
    priority: 'MUST',
    isPriorityConfirmed: false,
    issueCount: 1,
    change: 'ADDED',
    changedOrder: 19,
    source: '4. 결제 · 둘째 문단 1번째 문장',
    changeNote: 'v2에서 추가',
  },
  {
    id: 3,
    label: 'R-03',
    text: '회원가입은 30초 이내에 완료할 수 있어야 한다.',
    section: '2. 회원',
    fields: ['UX'],
    priority: 'MUST',
    isPriorityConfirmed: true,
    issueCount: 0,
    changedOrder: 18,
    source: '2. 회원 · 첫째 문단 1번째 문장',
    changeNote: 'v1부터 그대로',
  },
  {
    id: 15,
    label: 'R-15',
    text: '마케팅 수신 동의는 필수 약관과 함께 받는다.',
    section: '4. 결제',
    fields: ['POLICY'],
    priority: 'SHOULD',
    isPriorityConfirmed: false,
    issueCount: 1,
    changedOrder: 17,
    source: '4. 결제 · 첫째 문단 3번째 문장',
    changeNote: 'v1부터 그대로',
  },
  {
    id: 9,
    label: 'R-09',
    text: '적절한 시점에 주문 알림을 보낸다.',
    section: '3. 알림',
    fields: ['UX'],
    priority: 'SHOULD',
    isPriorityConfirmed: true,
    issueCount: 2,
    changedOrder: 16,
    source: '3. 알림 · 첫째 문단 1번째 문장',
    changeNote: 'v1부터 그대로',
  },
  {
    id: 4,
    label: 'R-04',
    text: '소셜 로그인(카카오, 네이버)을 지원한다.',
    section: '2. 회원',
    fields: ['TECH'],
    priority: 'EXCLUDED',
    isPriorityConfirmed: true,
    issueCount: 0,
    change: 'MODIFIED',
    changedOrder: 15,
    previous: { version: 'v1.1', text: '소셜 로그인(카카오)을 지원한다.' },
    source: '2. 회원 · 첫째 문단 2번째 문장',
    changeNote: 'v2에서 수정',
  },
  {
    id: 44,
    label: 'R-44',
    text: '주문 상태가 바뀔 때 앱 푸시를 보낸다.',
    section: '3. 알림',
    fields: ['TECH'],
    priority: 'COULD',
    isPriorityConfirmed: false,
    issueCount: 0,
    change: 'ADDED',
    changedOrder: 14,
    source: '3. 알림 · 둘째 문단 1번째 문장',
    changeNote: 'v2에서 추가',
  },
  {
    id: 45,
    label: 'R-45',
    text: '비회원도 장바구니를 쓸 수 있다.',
    section: '7. 장바구니',
    fields: ['POLICY', 'TECH'],
    priority: 'SHOULD',
    isPriorityConfirmed: false,
    issueCount: 1,
    change: 'ADDED',
    changedOrder: 13,
    source: '7. 장바구니 · 첫째 문단 1번째 문장',
    changeNote: 'v2에서 추가',
  },
  {
    id: 10,
    label: 'R-10',
    text: '알림은 앱 푸시와 이메일로 보낸다.',
    section: '3. 알림',
    fields: ['TECH'],
    priority: 'MUST',
    isPriorityConfirmed: true,
    issueCount: 0,
    changedOrder: 12,
    source: '3. 알림 · 첫째 문단 2번째 문장',
    changeNote: 'v1부터 그대로',
  },
  {
    id: 11,
    label: 'R-11',
    text: '주문이 완료되면 확인 메일을 반드시 보낸다.',
    section: '3. 알림',
    fields: ['POLICY'],
    priority: 'MUST',
    isPriorityConfirmed: true,
    issueCount: 0,
    changedOrder: 11,
    source: '3. 알림 · 첫째 문단 3번째 문장',
    changeNote: 'v1부터 그대로',
  },
  {
    id: 21,
    label: 'R-21',
    text: '상품 상세 화면은 1초 안에 떠야 한다.',
    section: '5. 상품',
    fields: ['UX', 'TECH'],
    priority: 'SHOULD',
    isPriorityConfirmed: true,
    issueCount: 1,
    change: 'MODIFIED',
    changedOrder: 10,
    previous: {
      version: 'v1.1',
      text: '최대 10장을 보여 주고 나머지는 더 보기로 연다.',
    },
    source: '5. 상품 · 첫째 문단 1번째 문장',
    changeNote: 'v2에서 수정',
  },
  {
    id: 22,
    label: 'R-22',
    text: '상품 상세에는 고해상도 이미지를 최대 20장 보여 준다.',
    section: '5. 상품',
    fields: ['UX'],
    priority: 'COULD',
    isPriorityConfirmed: false,
    issueCount: 1,
    changedOrder: 9,
    source: '5. 상품 · 첫째 문단 2번째 문장',
    changeNote: 'v1부터 그대로',
  },
  {
    id: 14,
    label: 'R-14',
    text: '결제는 계좌이체와 간편결제를 지원한다.',
    section: '4. 결제',
    fields: ['TECH'],
    priority: 'MUST',
    isPriorityConfirmed: true,
    issueCount: 0,
    changedOrder: 8,
    source: '4. 결제 · 첫째 문단 1번째 문장',
    changeNote: 'v1부터 그대로',
  },
  {
    id: 12,
    label: 'R-12',
    text: '찜 목록은 링크로만 공유한다.',
    section: '6. 찜 목록',
    fields: ['POLICY'],
    priority: 'COULD',
    isPriorityConfirmed: true,
    issueCount: 0,
    change: 'DELETED',
    changedOrder: 7,
    source: '6. 찜 목록 · 첫째 문단 1번째 문장 (v1.1)',
    changeNote: 'v2에서 삭제',
  },
];
