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
  userName: string;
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
  userName: '도윤',
  project: {
    name: '쇼핑몰 리뉴얼',
    summary: '동네 마트 온라인 주문을 더 빠르게 만드는 쇼핑몰 리뉴얼',
    document: { version: 'v2.1', requirementCount: 44 },
    issues: { total: 12, resolved: 7 },
    admin: '한서윤 (기획)',
    team: '7명 · 기획 1, 개발 4, 디자인 1, QA 1',
  },
  recentDecisions: [
    {
      id: 4,
      label: 'I-04',
      title: '2단계 인증은 결제할 때만',
      decidedBy: '한서윤',
      decidedAt: '10/15',
      reason: '가입 이탈을 줄이는 것이 1차 오픈 목표라서',
    },
    {
      id: 3,
      label: 'I-03',
      title: '찜 목록 공유는 링크로만',
      decidedBy: '한서윤',
      decidedAt: '10/10',
      reason: '친구 초대 기능은 다음 버전 범위라서',
    },
    {
      id: 2,
      label: 'I-02',
      title: '상품 이미지는 최대 10장',
      decidedBy: '한서윤',
      decidedAt: '10/9',
      reason: '상품 상세 화면 1초 로딩 목표를 지키려고',
    },
  ],
  myFields: [FIELD.TECH],
  myIssues: [
    {
      id: 7,
      sentenceNo: 3,
      title: '상품 상세 1초 ↔ 고해상도 이미지 20장',
      meta: '수치·제약 불일치 · 5. 상품',
      severity: 'MEDIUM',
    },
    {
      id: 5,
      sentenceNo: 5,
      title: '결제 실패 처리가 빠졌어요',
      meta: '누락 · 4. 결제',
      severity: 'HIGH',
    },
  ],
};
