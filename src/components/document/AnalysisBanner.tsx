import { useEffect, useRef } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router';

import Button from '@/components/ui/Button';
import useToast from '@/components/ui/useToast';
import {
  documentKeys,
  useAiJob,
  useRetryAnalysis,
  useStartAnalysis,
} from '@/features/document/hooks';
import { teamKeys } from '@/features/team/hooks';
import { getErrorMessage, toApiError } from '@/lib/apiError';
import { useAnalysisStore } from '@/store/analysisStore';

import type { DocumentVersionStatus } from '@/features/document/types';

interface AnalysisBannerProps {
  projectId: number;
  versionId: number;
  // 서버 기준 버전 상태 · 최근 분석 작업 (어느 기기에서 봐도 같은 안내)
  versionStatus: DocumentVersionStatus;
  analysisJobId: number | null;
  // 최신 버전만 분석을 시작 · 다시 시도할 수 있음
  isLatest: boolean;
  // 분석 시작 · 다시 시도는 관리자 기획자만
  canRun: boolean;
  // 새 버전 확인(MATCHING)을 이 사람이 직접 하는지 (기획 관리자면 화면이 확인 폼을 보여 줌)
  canCheckVersion: boolean;
}

const BANNER = {
  info: 'bg-primary-soft',
  danger: 'bg-danger-soft',
  muted: 'bg-subtle',
} as const;

const Banner = ({
  tone,
  title,
  description,
  role = 'status',
  action,
  children,
}: {
  tone: keyof typeof BANNER;
  title: string;
  description: string;
  role?: 'status' | 'alert';
  action?: React.ReactNode;
  children?: React.ReactNode;
}) => (
  <div
    role={role}
    className={`flex flex-col gap-3 rounded-xl px-5 py-3.5 leading-normal ${BANNER[tone]}`}
  >
    <div className="flex items-center gap-3">
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p
          className={`text-sm font-semibold ${tone === 'danger' ? 'text-danger' : tone === 'info' ? 'text-primary' : 'text-fg'}`}
        >
          {title}
        </p>
        <p className="text-[13px] text-fg-sub">{description}</p>
      </div>
      {action}
    </div>
    {children}
  </div>
);

// 원문 검토 위 AI 분석 상태 (DOC-08 · DOC-09). 브라우저에 기억한 작업이 아니라 서버의 버전 상태로 보여 줌
// 분석 시작 전 · 진행 중(%) · 실패 · 새 버전 확인 대기. 끝나면 사라짐
const AnalysisBanner = ({
  projectId,
  versionId,
  versionStatus,
  analysisJobId,
  isLatest,
  canRun,
  canCheckVersion,
}: AnalysisBannerProps) => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  // 옛 서버(analysisJobId 없음)면 이 브라우저가 시작할 때 기억한 작업으로
  const storedJob = useAnalysisStore((state) => state.jobs[projectId]);
  const clearJob = useAnalysisStore((state) => state.clearJob);
  const jobId =
    analysisJobId ??
    (storedJob?.versionId === versionId ? storedJob.jobId : undefined);
  // 최근 작업은 늘 불러옴 (재검사는 버전이 이미 READY여도 돌고 있을 수 있음)
  const jobQuery = useAiJob(jobId);
  const retry = useRetryAnalysis(projectId);
  const start = useStartAnalysis();
  const job = jobQuery.data;
  const jobStatus = job?.status;
  const isJobRunning = jobStatus === 'QUEUED' || jobStatus === 'RUNNING';
  const isRunning = versionStatus === 'ANALYZING' || isJobRunning;

  const refreshVersion = () => {
    void queryClient.invalidateQueries({
      queryKey: documentKeys.version(versionId),
    });
    void queryClient.invalidateQueries({
      queryKey: documentKeys.versions(projectId),
    });
  };

  // 도는 걸 본 뒤 작업이 끝나면(DONE · FAILED) 원문 · 문제 목록 · 홈을 새로 불러옴
  // 버전이 아직 ANALYZING으로 남아 있는데 작업이 이미 끝났어도 새로 불러옴
  const sawRunningRef = useRef(false);
  useEffect(() => {
    if (isJobRunning) sawRunningRef.current = true;
    const isFinished = jobStatus === 'DONE' || jobStatus === 'FAILED';
    if (!isFinished) return;
    if (!sawRunningRef.current && versionStatus !== 'ANALYZING') return;
    const sawRunning = sawRunningRef.current;
    sawRunningRef.current = false;
    clearJob(projectId);
    refreshVersion();
    void queryClient.invalidateQueries({ queryKey: documentKeys.reviews() });
    void queryClient.invalidateQueries({ queryKey: teamKeys.home(projectId) });
    if (jobStatus === 'DONE' && sawRunning) {
      showToast({ message: 'AI 분석이 끝났어요.' });
    }
    // refreshVersion은 매번 새로 만들어지지만 같은 일을 함
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isJobRunning, jobStatus, versionStatus, projectId, versionId]);

  const showError = (error: unknown) =>
    showToast({ type: 'error', message: getErrorMessage(error) });

  if (!isLatest || (versionStatus === 'READY' && !isJobRunning)) return null;

  // 올리고 분석을 시작하지 않은 버전 (추출 확인 중에 다른 화면으로 감 등). 언제든 이어서
  if (
    !isRunning &&
    (versionStatus === 'EXTRACTED' || versionStatus === 'CHECKING')
  ) {
    const needsCheck = versionStatus === 'CHECKING';
    return (
      <Banner
        tone="muted"
        title="아직 AI 분석을 시작하지 않은 기획서예요"
        description={
          canRun
            ? needsCheck
              ? '표 · 2단으로 보이는 구간을 확인하면 분석을 시작할 수 있어요.'
              : '분석을 시작하면 서로 맞지 않는 문장을 찾아 드려요.'
            : '기획자가 분석을 시작하면 확인할 문제를 볼 수 있어요.'
        }
        action={
          canRun &&
          (needsCheck ? (
            <Button
              size="sm"
              onClick={() => navigate(`/documents/upload?resume=${versionId}`)}
            >
              추출 확인 이어서 하기
            </Button>
          ) : (
            <Button
              size="sm"
              isLoading={start.isPending}
              onClick={() =>
                start.mutate(
                  { projectId, versionId },
                  { onSuccess: refreshVersion, onError: showError },
                )
              }
            >
              분석 시작
            </Button>
          ))
        }
      />
    );
  }

  if (versionStatus === 'FAILED' && !isJobRunning) {
    const message = job?.errorMessage;
    return (
      <Banner
        tone="danger"
        role="alert"
        title="AI 분석을 마치지 못했어요"
        description={
          canRun
            ? (message ?? '다시 시도하면 처음부터 다시 분석해요.')
            : '기획자가 다시 시도하면 분석이 이어져요.'
        }
        action={
          canRun && (
            <Button
              variant="outline"
              size="sm"
              isLoading={retry.isPending || start.isPending}
              onClick={() =>
                // 작업이 있으면 그 작업을 다시 시도, 없으면(옛 데이터) 분석을 새로 시작
                jobId !== undefined
                  ? retry.mutate(
                      { jobId, versionId },
                      { onSuccess: refreshVersion, onError: showError },
                    )
                  : start.mutate(
                      { projectId, versionId },
                      { onSuccess: refreshVersion, onError: showError },
                    )
              }
            >
              다시 시도
            </Button>
          )
        }
      />
    );
  }

  // 새 버전에서 AI가 확실하지 않은 짝이 남아 기획자 확인을 기다림 (확인하는 사람에게는 화면이 확인 폼을 보여 줌)
  if (versionStatus === 'MATCHING' && !isJobRunning) {
    if (canCheckVersion) return null;
    return (
      <Banner
        tone="muted"
        title="기획자가 새 버전을 확인하고 있어요"
        description="확인이 끝나면 확인할 문제를 볼 수 있어요."
      />
    );
  }

  // 분석 중: 진행률 (작업을 아직 못 불러왔으면 0%)
  const errorStatus = jobQuery.isError ? toApiError(jobQuery.error).status : 0;
  const progress = Math.min(99, Math.max(0, job?.progress ?? 0));
  const runningTitle =
    job?.kind === 'REVERIFY'
      ? '새 버전에서 바뀐 문장을 다시 검사하고 있어요'
      : job?.kind === 'VERSION_MATCH'
        ? 'AI가 새 버전을 이전 버전과 맞춰 보고 있어요'
        : 'AI가 기획서를 분석하고 있어요';
  return (
    <Banner
      tone="info"
      title={`${runningTitle} · ${progress}%`}
      description="몇 분 걸릴 수 있어요. 다른 화면으로 가도 분석은 계속돼요."
      action={
        jobQuery.isError &&
        errorStatus >= 500 && (
          <Button
            variant="outline"
            size="sm"
            isLoading={jobQuery.isRefetching}
            onClick={() => void jobQuery.refetch()}
          >
            다시 불러오기
          </Button>
        )
      }
    >
      <div
        role="progressbar"
        aria-label="AI 분석 진행률"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="h-1.5 w-full overflow-hidden rounded-full bg-surface"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-500 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>
    </Banner>
  );
};

export default AnalysisBanner;
