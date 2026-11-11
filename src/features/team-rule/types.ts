// 백엔드 teamrule DTO와 같은 필드 이름

// TEAM 팀 규칙 · LEGAL 법 · 규제
export type TeamRuleCategory = 'TEAM' | 'LEGAL';

// RULE-01 팀 규칙 한 줄
export interface TeamRule {
  ruleId: number;
  content: string;
  category: TeamRuleCategory;
  // 검사에 쓰는 중인지
  active: boolean;
  // 이 규칙을 어긴 미결 이슈 (팀의 모든 프로젝트)
  violationCount: number;
  violationIssueIds: number[];
}

// RULE-02 추가 · RULE-03 수정 (보낸 칸만 바뀜, active는 수정에서만)
export interface TeamRuleRequest {
  content?: string;
  category?: TeamRuleCategory;
  active?: boolean;
}

// 추가 · 수정 · 삭제 결과. 재검사 작업은 프로젝트마다 하나 (끄거나 지우면 빈 배열)
export interface TeamRuleSaveResponse {
  ruleId: number;
  recheckJobs: { projectId: number; jobId: number }[];
}
