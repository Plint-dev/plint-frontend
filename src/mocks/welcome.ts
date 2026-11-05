import { FIELD } from '@/types/code';

import type { Field } from '@/types/code';

// TODO: 합류 첫 화면 API 연결 후 조회 값으로 교체

export interface WelcomeDecision {
  id: number;
  label: string;
  title: string;
  decidedBy: string;
  decidedAt: string;
  reason: string;
}

export interface WelcomeIssue {
  id: number;
  // 기획서 문장 번호
  sentenceNo: number;
  title: string;
  meta: string;
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface WelcomeData {
  teamName: string;
  project: {
    name: string;
    summary: string;
    // null이면 아직 기획서가 없음
    document: { version: string; requirementCount: number } | null;
    issues: { total: number; resolved: number };
    admin: string;
    team: string;
  };
  recentDecisions: WelcomeDecision[];
  // 비어 있으면 담당 분야가 아직 없음
  myFields: Field[];
  myIssues: WelcomeIssue[];
}

export const MOCK_WELCOME: WelcomeData = {
  teamName: '그로서리랩',
  project: {
    name: '쇼핑몰 리뉴얼',
    summary: '동네 마트 온라인 주문을 더 빠르게 만드는 쇼핑몰 리뉴얼',
    document: { version: 'v2.1', requirementCount: 44 },
    issues: { total: 12, resolved: 7 },
    admin: '한서윤 (기획)',
    team: '7명 · 기획 1, 개발 4, 디자인 1, QA 1',
  },
  // 이슈 목업(mocks/issue.ts)의 결정된 이슈와 같은 번호 · 제목
  recentDecisions: [
    {
      id: 23,
      label: 'I-23',
      title: '주문 취소 가능 시간이 애매해요',
      decidedBy: '한서윤',
      decidedAt: '10/15',
      reason: '결제 후 30분 안에만 취소하도록 정함',
    },
    {
      id: 21,
      label: 'I-21',
      title: '배송지 최대 개수가 적혀 있지 않아요',
      decidedBy: '한서윤',
      decidedAt: '10/10',
      reason: '배송지는 최대 5개까지로 정함',
    },
    {
      id: 20,
      label: 'I-20',
      title: '쿠폰 중복 사용 여부가 정해지지 않았어요',
      decidedBy: '한서윤',
      decidedAt: '10/9',
      reason: '1차 오픈은 주문당 쿠폰 1장만',
    },
  ],
  myFields: [FIELD.TECH],
  // 이슈 목업의 미해결 이슈와 같은 번호 · 제목 · 심각도
  myIssues: [
    {
      id: 6,
      sentenceNo: 5,
      title: '결제 실패 처리가 빠졌어요',
      meta: '누락 · 4. 결제',
      severity: 'HIGH',
    },
    {
      id: 7,
      sentenceNo: 3,
      title: '"적절한 시점"이 언제인지 정해지지 않았어요',
      meta: '모호함 · 3. 알림',
      severity: 'LOW',
    },
  ],
};
