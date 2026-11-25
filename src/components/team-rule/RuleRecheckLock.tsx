import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';

import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import { useMember } from '@/features/auth/member';
import { documentApi } from '@/features/document/api';
import { teamRuleApi } from '@/features/team-rule/api';
import {
  refreshRuleViolations,
  teamRuleKeys,
  useRuleRechecks,
} from '@/features/team-rule/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { cn } from '@/lib/cn';
import { useRuleRecheckStore } from '@/store/ruleRecheckStore';

const ResultRow = ({
  label,
  value,
  isDanger = false,
}: {
  label: string;
  value: string;
  isDanger?: boolean;
}) => (
  <div className="flex items-center justify-between gap-4 py-2.5 [&:not(:first-child)]:border-t [&:not(:first-child)]:border-line">
    <dt className={isDanger ? 'text-danger' : 'text-fg-sub'}>{label}</dt>
    <dd className={cn('font-semibold', isDanger && 'text-danger')}>{value}</dd>
  </div>
);

const isFinished = (status: string) => status === 'DONE' || status === 'FAILED';

// 팀 규칙 저장 뒤 재검사가 끝날 때까지 화면 전체를 막는 창 (닫기 없음)
// 끝나면 새로 찾은 위반 · 닫은 이슈 · 실패한 프로젝트를 보여 주고 확인을 눌러야 풀림
const RuleRecheckLock = () => {
  const { team } = useMember();
  const queryClient = useQueryClient();
  const showApiError = useApiErrorToast();
  const lock = useRuleRecheckStore((state) => state.lock);
  const start = useRuleRecheckStore((state) => state.start);
  const replaceJob = useRuleRecheckStore((state) => state.replaceJob);
  const clear = useRuleRecheckStore((state) => state.clear);
  const [isRetrying, setIsRetrying] = useState(false);

  // 다른 탭 · 기기에서 저장해 진행 중인 재검사가 있으면 (규칙을 바꿀 수 있는 대표 관리자만) 이어서 잠금
  useEffect(() => {
    if (lock || !team.isOwner) return;
    let isCancelled = false;
    teamRuleApi
      .getRechecks(team.teamId)
      .then((running) => {
        if (!isCancelled && running.length > 0) {
          start({
            teamId: team.teamId,
            jobIds: running.map((job) => job.jobId),
            closedIssues: 0,
          });
        }
      })
      .catch(() => {});
    return () => {
      isCancelled = true;
    };
  }, [lock, team.isOwner, team.teamId, start]);

  const rechecksQuery = useRuleRechecks(lock?.teamId ?? 0, lock?.jobIds ?? []);
  const jobs = rechecksQuery.data ?? [];
  // 끄기 · 삭제만 저장하면 다시 검사할 게 없어 작업 없이 바로 결과
  const hasJobs = (lock?.jobIds.length ?? 0) > 0;
  const isDone =
    lock !== null &&
    (!hasJobs ||
      (rechecksQuery.data !== undefined &&
        jobs.length > 0 &&
        jobs.every((job) => isFinished(job.status))));
  // 볼 수 있는 작업이 하나도 없으면(지워졌거나 다른 팀) 막아 둘 이유가 없음
  const isGone =
    hasJobs && rechecksQuery.data !== undefined && jobs.length === 0;

  // 끝나면 뒤 화면(원문 검토 · 이슈 · 규칙 목록)을 바로 새로 받음. 끝난 묶음마다 한 번
  const refreshedKey = useRef<string>(undefined);
  useEffect(() => {
    // 잠금이 풀리면 다음 저장(작업 없는 저장 포함)에서 다시 새로 받게
    if (!lock) {
      refreshedKey.current = undefined;
      return;
    }
    if (!isDone) return;
    const key = lock.jobIds.join(',');
    if (refreshedKey.current === key) return;
    refreshedKey.current = key;
    refreshRuleViolations(queryClient);
    void queryClient.invalidateQueries({
      queryKey: teamRuleKeys.list(lock.teamId),
    });
  }, [isDone, lock, queryClient]);

  useEffect(() => {
    if (isGone) clear();
  }, [isGone, clear]);

  if (!lock || isGone) return null;

  const doneCount = jobs.filter((job) => isFinished(job.status)).length;
  const failedJobs = jobs.filter((job) => job.status === 'FAILED');
  const issueCount = jobs.reduce((sum, job) => sum + job.issueCount, 0);

  const retryFailed = async () => {
    setIsRetrying(true);
    try {
      for (const job of failedJobs) {
        const { jobId } = await documentApi.retryAiJob(job.jobId);
        replaceJob(job.jobId, jobId);
      }
    } catch (error) {
      showApiError(error);
    } finally {
      setIsRetrying(false);
    }
  };

  return (
    <Modal
      isOpen
      // 끝나기 전에는 Esc · 배경으로 닫지 않음
      onClose={() => {}}
      closeOnBackdrop={false}
      labelledBy="rule-recheck-title"
      className="w-[420px]"
    >
      {rechecksQuery.isError && !rechecksQuery.data ? (
        <div className="flex flex-col gap-5">
          <h2
            id="rule-recheck-title"
            className="text-lg leading-normal font-semibold"
          >
            검토 진행 상태를 불러오지 못했어요
          </h2>
          <p className="text-sm leading-normal text-fg-sub">
            {getErrorMessage(rechecksQuery.error)}
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={clear}>
              닫기
            </Button>
            <Button
              isLoading={rechecksQuery.isRefetching}
              onClick={() => void rechecksQuery.refetch()}
            >
              다시 불러오기
            </Button>
          </div>
        </div>
      ) : isDone ? (
        <div className="flex flex-col gap-5">
          <h2
            id="rule-recheck-title"
            className="text-lg leading-normal font-semibold"
          >
            기획서 검토를 마쳤어요
          </h2>
          {/* 결과는 항목 · 건수로 나란히 (문장으로 늘어놓으면 읽기 어려움) */}
          <dl className="flex flex-col rounded-lg bg-subtle px-4 py-1 text-sm leading-normal">
            {hasJobs && (
              <ResultRow
                label="새로 찾은 위반 이슈"
                value={`${issueCount}건`}
              />
            )}
            <ResultRow
              label="규칙이 바뀌어 종료한 이슈"
              value={`${lock.closedIssues}건`}
            />
            {failedJobs.length > 0 && (
              <ResultRow
                label="검토하지 못한 프로젝트"
                value={`${failedJobs.length}곳`}
                isDanger
              />
            )}
          </dl>
          <div className="flex justify-end gap-2">
            {failedJobs.length > 0 && (
              <Button
                variant="secondary"
                isLoading={isRetrying}
                onClick={() => void retryFailed()}
              >
                다시 시도
              </Button>
            )}
            <Button disabled={isRetrying} onClick={clear}>
              확인
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center gap-4 py-4 text-center">
          <span
            aria-hidden="true"
            className="size-8 animate-spin rounded-full border-3 border-primary border-t-transparent"
          />
          <h2
            id="rule-recheck-title"
            className="text-lg leading-normal font-semibold"
          >
            AI가 기획서를 다시 검토하고 있어요
          </h2>
          <p role="status" className="text-sm leading-normal text-fg-sub">
            바뀐 팀 규칙으로 원문을 확인하는 중이에요.
            {jobs.length > 1 && (
              <>
                <br />
                {doneCount} / {jobs.length}
              </>
            )}
          </p>
        </div>
      )}
    </Modal>
  );
};

export default RuleRecheckLock;
