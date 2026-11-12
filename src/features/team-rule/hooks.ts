import {
  type QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { documentApi } from '@/features/document/api';
import { documentKeys } from '@/features/document/hooks';
import { issueKeys } from '@/features/issue/hooks';
import { teamKeys } from '@/features/team/hooks';
import { teamRuleApi } from '@/features/team-rule/api';

import type { TeamRuleRequest } from '@/features/team-rule/types';

export const teamRuleKeys = {
  all: ['teamRule'] as const,
  list: (teamId: number) => [...teamRuleKeys.all, 'list', teamId] as const,
};

// RULE-01
export const useTeamRules = (teamId: number) =>
  useQuery({
    queryKey: teamRuleKeys.list(teamId),
    queryFn: () => teamRuleApi.getRules(teamId),
  });

// 규칙 위반이 바뀌면 이슈 · 홈 · 원문 검토(충돌 표시)를 새로 받음
export const refreshRuleViolations = (queryClient: QueryClient) => {
  void queryClient.invalidateQueries({ queryKey: issueKeys.all });
  void queryClient.invalidateQueries({ queryKey: teamKeys.homes() });
  void queryClient.invalidateQueries({ queryKey: documentKeys.reviews() });
  void queryClient.invalidateQueries({
    queryKey: documentKeys.versionDetails(),
  });
};

export type TeamRuleSaveVariables =
  | { action: 'CREATE'; body: TeamRuleRequest }
  | { action: 'UPDATE'; ruleId: number; body: TeamRuleRequest }
  | { action: 'DELETE'; ruleId: number };

// RULE-02 · 03 · 04. 바뀐 뒤 목록을 다시 받음 (실패해도: 다른 곳에서 지웠을 수 있음)
export const useSaveTeamRule = (teamId: number) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (variables: TeamRuleSaveVariables) => {
      switch (variables.action) {
        case 'CREATE':
          return teamRuleApi.createRule(teamId, variables.body);
        case 'UPDATE':
          return teamRuleApi.updateRule(variables.ruleId, variables.body);
        case 'DELETE':
          return teamRuleApi.deleteRule(variables.ruleId);
      }
    },
    onSettled: (_, __, variables) => {
      // 끄거나 지우면 재검사 없이 위반 이슈 담당자에게 알림만 가서 바로 새로 받음 (나머지는 재검사가 끝날 때)
      const isWithoutRecheck =
        variables.action === 'DELETE' ||
        (variables.action === 'UPDATE' && variables.body.active === false);
      if (isWithoutRecheck) {
        refreshRuleViolations(queryClient);
      }
      return queryClient.invalidateQueries({
        queryKey: teamRuleKeys.list(teamId),
      });
    },
  });
};

// 실패한 재검사 다시 시도 (DOC-09, 규칙이 켜져 있을 때만)
export const useRetryRuleRecheck = () =>
  useMutation({ mutationFn: documentApi.retryAiJob });
