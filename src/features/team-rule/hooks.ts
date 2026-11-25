import { type QueryClient, useQuery } from '@tanstack/react-query';

import { documentKeys } from '@/features/document/hooks';
import { issueKeys } from '@/features/issue/hooks';
import { teamKeys } from '@/features/team/hooks';
import { teamRuleApi } from '@/features/team-rule/api';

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

// RULE-05 저장 뒤 재검사 작업들을 끝날 때까지 2초마다 확인
export const useRuleRechecks = (teamId: number, jobIds: number[]) =>
  useQuery({
    queryKey: [...teamRuleKeys.all, 'rechecks', teamId, jobIds] as const,
    queryFn: () => teamRuleApi.getRechecks(teamId, jobIds),
    enabled: jobIds.length > 0,
    refetchInterval: (query) =>
      query.state.data?.every(
        (job) => job.status === 'DONE' || job.status === 'FAILED',
      )
        ? false
        : 2000,
  });
