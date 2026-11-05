// TODO: 팀 규칙 API 연결 후 조회 값으로 교체

export type TeamRuleCategory = 'TEAM' | 'LEGAL';

export interface TeamRule {
  id: number;
  text: string;
  category: TeamRuleCategory;
  description?: string;
  isEnabled: boolean;
  // 이 규칙을 어긴 문장으로 생긴 이슈 수
  violationCount: number;
}

export const MOCK_TEAM_RULES: TeamRule[] = [
  {
    id: 1,
    text: '마케팅 수신 동의는 필수 동의와 따로 받는다',
    category: 'LEGAL',
    description: '정보통신망법: 광고성 정보 수신 동의는 별도로 받아야 함',
    isEnabled: true,
    violationCount: 1,
  },
  {
    id: 2,
    text: '개인정보는 수집 목적과 보관 기간을 함께 적는다',
    category: 'TEAM',
    isEnabled: true,
    violationCount: 0,
  },
  {
    id: 3,
    text: '결제 화면에는 환불 정책 링크를 둔다',
    category: 'TEAM',
    isEnabled: true,
    violationCount: 0,
  },
  {
    id: 4,
    text: '비밀번호는 8자 이상, 영문·숫자를 함께 쓴다',
    category: 'TEAM',
    isEnabled: false,
    violationCount: 0,
  },
];

// 규칙을 바꾼 뒤 기획서를 다시 검사하는 데 걸리는 시간 (목업)
export const MOCK_RECHECK_MS = 4000;
