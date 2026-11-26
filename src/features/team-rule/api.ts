import { http } from '@/lib/axios';

import type {
  RuleRecheckStatus,
  TeamRule,
  TeamRuleRequest,
  TeamRuleSaveResponse,
} from '@/features/team-rule/types';

export const teamRuleApi = {
  // RULE-01 팀 규칙 목록
  getRules: (teamId: number) => http.get<TeamRule[]>(`/teams/${teamId}/rules`),
  // RULE-02 팀 규칙 추가 (적용 프로젝트 재검사)
  createRule: (teamId: number, body: TeamRuleRequest) =>
    http.post<TeamRuleSaveResponse>(`/teams/${teamId}/rules`, body),
  // RULE-03 팀 규칙 수정 · 켜고 끄기 (문장 · 분류를 고치거나 다시 켜면 재검사, 적용 프로젝트만 바꾸면 새로 들어온 곳만)
  updateRule: (ruleId: number, body: TeamRuleRequest) =>
    http.patch<TeamRuleSaveResponse>(`/rules/${ruleId}`, body),
  // RULE-05 재검사 상태. jobIds가 없으면 팀에서 진행 중인 작업
  getRechecks: (teamId: number, jobIds?: number[]) =>
    http.get<RuleRecheckStatus[]>(`/teams/${teamId}/rules/rechecks`, {
      params: jobIds?.length ? { jobIds: jobIds.join(',') } : undefined,
    }),
  // RULE-04 팀 규칙 삭제
  deleteRule: (ruleId: number) =>
    http.delete<TeamRuleSaveResponse>(`/rules/${ruleId}`),
};
