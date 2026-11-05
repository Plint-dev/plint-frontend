import { useCallback, useEffect, useState } from 'react';

import {
  AI_POLL_INTERVAL_MS,
  DEFAULT_PERSPECTIVES,
  MOCK_AI_DELAY_MS,
  MOCK_AI_FAIL_ONCE_IDS,
  MOCK_PERSPECTIVES,
  mockAiFailed,
  mockAiGenerated,
} from '@/mocks/issueAi';

import type { AiJudgeStatus, IssuePerspective } from '@/mocks/issueAi';

// 목업에서 작업이 끝나기까지 다시 조회하는 횟수
const MOCK_POLLS_UNTIL_DONE = Math.ceil(MOCK_AI_DELAY_MS / AI_POLL_INTERVAL_MS);

// 이슈의 AI 관점 · 참고 선택지 상태 (ISS-05)
// 처음 열면 GENERATING → 끝날 때까지 몇 초마다 다시 조회 → READY 또는 FAILED
// 다른 이슈로 옮기면 화면이 새로 만들어져서 그 이슈 기준으로 다시 시작함 (IssueDetailPage key)
const useIssueAiJudge = (issueId: number) => {
  const [status, setStatus] = useState<AiJudgeStatus>(() => {
    if (mockAiGenerated.has(issueId)) return 'READY';
    if (mockAiFailed.has(issueId)) return 'FAILED';
    return 'GENERATING';
  });

  // TODO: ISS-05를 AI_POLL_INTERVAL_MS마다 다시 불러 status가 바뀌면 멈춤 (TanStack Query refetchInterval)
  useEffect(() => {
    if (status !== 'GENERATING') return;
    let polls = 0;
    const timer = window.setInterval(() => {
      polls += 1;
      if (polls < MOCK_POLLS_UNTIL_DONE) return;
      if (MOCK_AI_FAIL_ONCE_IDS.has(issueId)) {
        MOCK_AI_FAIL_ONCE_IDS.delete(issueId);
        mockAiFailed.add(issueId);
        setStatus('FAILED');
        return;
      }
      mockAiGenerated.add(issueId);
      setStatus('READY');
    }, AI_POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [issueId, status]);

  // TODO: AI 작업 재시도 API(DOC-09) 연결
  // 실패 상태는 다시 시도할 때만 풂
  const retry = useCallback(() => {
    mockAiFailed.delete(issueId);
    setStatus('GENERATING');
  }, [issueId]);

  const perspectives: IssuePerspective[] =
    status === 'READY'
      ? (MOCK_PERSPECTIVES[issueId] ?? DEFAULT_PERSPECTIVES)
      : [];

  return { status, perspectives, retry };
};

export default useIssueAiJudge;
