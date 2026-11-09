import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';

import Button from '@/components/ui/Button';
import useToast from '@/components/ui/useToast';
import {
  documentKeys,
  useAiJob,
  useRetryAnalysis,
} from '@/features/document/hooks';
import { teamKeys } from '@/features/team/hooks';
import { getErrorMessage, toApiError } from '@/lib/apiError';
import { useAnalysisStore } from '@/store/analysisStore';

interface AnalysisBannerProps {
  projectId: number;
  // 다시 시도는 관리자 기획자만
  canRetry: boolean;
}

// 원문 검토 위 AI 분석 진행 상태 (DOC-08). 끝나면 사라지고, 실패하면 다시 시도 (DOC-09)
const AnalysisBanner = ({ projectId, canRetry }: AnalysisBannerProps) => {
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const job = useAnalysisStore((state) => state.jobs[projectId]);
  const clearJob = useAnalysisStore((state) => state.clearJob);
  const jobQuery = useAiJob(job?.jobId);
  const retry = useRetryAnalysis(projectId);
  const status = jobQuery.data?.status;

  // 끝나면 원문 · 홈을 새로 불러오고 기억한 작업을 지움
  useEffect(() => {
    if (!job || status !== 'DONE') return;
    clearJob(projectId);
    void queryClient.invalidateQueries({
      queryKey: documentKeys.version(job.versionId),
    });
    void queryClient.invalidateQueries({ queryKey: teamKeys.home(projectId) });
    showToast({ message: 'AI 분석이 끝났어요.' });
  }, [job, status, projectId, clearJob, queryClient, showToast]);

  // 작업을 찾을 수 없으면(다른 계정 · 지워진 작업) 더 보여 주지 않음
  useEffect(() => {
    if (jobQuery.isError && toApiError(jobQuery.error).status === 404) {
      clearJob(projectId);
    }
  }, [jobQuery.isError, jobQuery.error, projectId, clearJob]);

  if (!job || status === 'DONE') return null;

  if (status === 'FAILED') {
    return (
      <div
        role="alert"
        className="flex items-center gap-3 rounded-xl bg-danger-soft px-5 py-3.5"
      >
        <div className="flex min-w-0 flex-1 flex-col gap-0.5 leading-normal">
          <p className="text-sm font-semibold text-danger">
            AI 분석을 마치지 못했어요
          </p>
          <p className="text-[13px] text-fg-sub">
            {canRetry
              ? '다시 시도하면 처음부터 다시 분석해요.'
              : '기획자가 다시 시도하면 분석이 이어져요.'}
          </p>
        </div>
        {canRetry && (
          <Button
            variant="outline"
            size="sm"
            isLoading={retry.isPending}
            onClick={() =>
              retry.mutate(job, {
                onError: (error) =>
                  showToast({ type: 'error', message: getErrorMessage(error) }),
              })
            }
          >
            다시 시도
          </Button>
        )}
      </div>
    );
  }

  return (
    <div
      role="status"
      className="flex flex-col gap-0.5 rounded-xl bg-primary-soft px-5 py-3.5 leading-normal"
    >
      <p className="text-sm font-semibold text-primary">
        AI가 기획서를 분석하고 있어요
      </p>
      <p className="text-[13px] text-fg-sub">
        몇 분 걸릴 수 있어요. 다른 화면으로 가도 분석은 계속돼요.
      </p>
    </div>
  );
};

export default AnalysisBanner;
