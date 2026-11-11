import type { TeamRuleCategory } from '@/features/team-rule/types';

export const TEAM_RULE_CATEGORY_LABEL: Record<TeamRuleCategory, string> = {
  TEAM: '팀 규칙',
  LEGAL: '법·규제',
};

// 서버 규칙 문장 길이 제한 (TeamRuleService.CONTENT_LIMIT)
export const TEAM_RULE_MAX_LENGTH = 300;
