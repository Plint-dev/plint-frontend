import StatusDot from '@/components/ui/StatusDot';
import { useAiJob } from '@/features/document/hooks';

import type { DocumentVersionStatus } from '@/features/document/types';

interface AnalysisStatusChipProps {
  versionStatus: DocumentVersionStatus;
  analysisJobId: number | null;
}

// 11/26 17:56 (서울 기준)
const formatFinished = (dateTime: string) => {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Seoul',
      month: 'numeric',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(dateTime))
      .map((part) => [part.type, part.value]),
  );
  return `${parts.month}/${parts.day} ${parts.hour}:${parts.minute}`;
};

// 원문 검토 제목 옆 분석 상태. 띠는 끝나면 사라지지만 이건 늘 보임 (분석 완료 · 중 · 전 · 실패)
const AnalysisStatusChip = ({
  versionStatus,
  analysisJobId,
}: AnalysisStatusChipProps) => {
  // 같은 작업을 띠(AnalysisBanner)도 불러서 요청은 한 번 (react-query가 묶음)
  const jobQuery = useAiJob(analysisJobId ?? undefined);
  const job = jobQuery.data;
  const isJobRunning = job?.status === 'QUEUED' || job?.status === 'RUNNING';

  if (versionStatus === 'ANALYZING' || isJobRunning) {
    return (
      <StatusDot
        color="blue"
        label={`${job?.kind === 'REVERIFY' ? '재검사 중' : '분석 중'} ${Math.min(99, job?.progress ?? 0)}%`}
      />
    );
  }
  if (versionStatus === 'FAILED') {
    return <StatusDot color="red" label="분석 실패" />;
  }
  if (versionStatus === 'EXTRACTED' || versionStatus === 'CHECKING') {
    return <StatusDot color="gray" label="분석 전" />;
  }
  if (versionStatus === 'MATCHING') {
    return <StatusDot color="yellow" label="새 버전 확인 중" />;
  }
  return (
    <StatusDot
      color="green"
      label={
        job?.status === 'DONE' && job.finishedAt
          ? `분석 완료 · ${formatFinished(job.finishedAt)}`
          : '분석 완료'
      }
    />
  );
};

export default AnalysisStatusChip;
