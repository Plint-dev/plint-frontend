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
  // 팀의 모든 프로젝트에 적용하는지 (기존 규칙 · 기본)
  allProjects: boolean;
  // 고른 적용 프로젝트 (allProjects면 빈 배열, 이름순)
  projects: TeamRuleProject[];
  // 이 규칙을 어긴 미결 이슈 (적용 프로젝트 전체)
  violationCount: number;
  violationIssueIds: number[];
}

export interface TeamRuleProject {
  projectId: number;
  name: string;
}

// RULE-02 추가 · RULE-03 수정 (보낸 칸만 바뀜, active는 수정에서만)
// allProjects가 false면 projectIds(같은 팀 프로젝트 1개 이상) 필수
export interface TeamRuleRequest {
  content?: string;
  category?: TeamRuleCategory;
  active?: boolean;
  allProjects?: boolean;
  projectIds?: number[];
}

// 추가 · 수정 · 삭제 결과. 재검사 작업은 프로젝트마다 하나 (끄거나 지우면 빈 배열)
export interface TeamRuleSaveResponse {
  ruleId: number;
  recheckJobs: { projectId: number; jobId: number }[];
  // 고치거나 끄거나 지워서 닫은 이 규칙의 위반 이슈 수
  closedIssues: number;
}

// RULE-05 재검사 작업 상태. issueCount는 그 작업이 새로 만든 위반 이슈 수
export interface RuleRecheckStatus {
  jobId: number;
  projectId: number;
  ruleId: number;
  status: 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED';
  errorMessage: string | null;
  issueCount: number;
}
