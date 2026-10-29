import type { ConflictType } from '@/mocks/review';

export const CONFLICT_TYPE_LABEL: Record<ConflictType, string> = {
  CONTRADICTION: '서로 맞지 않음',
  NUMBER_MISMATCH: '숫자가 맞지 않음',
  PRIORITY_CONFLICT: '우선순위가 부딪힘',
  AMBIGUOUS: '애매함',
  MISSING: '빠진 내용',
  INFEASIBLE: '실현이 어려움',
  TEAM_RULE: '팀 규칙 위반',
  LEGAL: '법 위반 위험',
};

// 문제 번호를 ① ② 처럼 표시
export const circled = (no: number) => String.fromCharCode(0x2460 + no - 1);
