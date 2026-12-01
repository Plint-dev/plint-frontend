import { useCallback, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router';

import UploadFlow from '@/components/document/UploadFlow';
import useUploadLeaveGuard from '@/components/document/useUploadLeaveGuard';
import Button from '@/components/ui/Button';
import {
  useReplaceFile,
  useStartAnalysis,
  useUploadVersion,
  useVersions,
} from '@/features/document/hooks';
import { useCurrentProject } from '@/features/team/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { documentUploadPath } from '@/lib/documentUploadPath';

import type { UploadServer } from '@/components/document/UploadFlow';

// 큰 버전 +1 (v2.1 → v3). 서버와 같은 규칙
const nextMajorLabel = (label: string) => {
  const major = Number(/^v(\d+)/.exec(label)?.[1]);
  return Number.isNaN(major) ? '' : `v${major + 1}`;
};

// 06a 새 버전 올리기 → 추출 결과 확인 → AI 분석 → 원문 검토에서 새 버전 확인 (06b~06e)
// 기획 직무 + 관리자 전용
const DocumentNewVersionPage = () => {
  const navigate = useNavigate();
  const { projectsQuery, project } = useCurrentProject();
  const versionsQuery = useVersions(project?.projectId);
  const { mutateAsync: uploadVersion } = useUploadVersion();
  const { mutateAsync: replaceFile } = useReplaceFile();
  const { mutateAsync: startAnalysis } = useStartAnalysis();
  // 처음 올릴 때의 최신 버전 (올린 뒤 목록이 새로 와도 06a 표시는 그대로)
  const [fromLabel, setFromLabel] = useState<string | null>(null);
  const latest = versionsQuery.data?.find((item) => item.latest);
  if (latest && fromLabel === null) setFromLabel(latest.version);
  const projectId = project?.projectId;

  const server = useMemo<UploadServer>(
    () => ({
      upload: async ({ file, text }, versionId) => {
        if (versionId !== null) return replaceFile({ versionId, file, text });
        return uploadVersion({ projectId: projectId ?? 0, file, text });
      },
      analyze: async (versionId, extractResult) => {
        if (projectId === undefined) return;
        await startAnalysis({ projectId, versionId, extractResult });
      },
    }),
    [projectId, replaceFile, startAnalysis, uploadVersion],
  );
  // 올리던 중 · 분석 시작 전에 다른 화면으로 가면 한 번 알림 (TC-10)
  const leaveGuard = useUploadLeaveGuard('새 버전');
  // 뒤로가기로 빈 새 버전 올리기 화면에 다시 오지 않게 기록을 바꿈
  const handleAnalyzed = useCallback(() => {
    leaveGuard.markAnalysisStarted();
    navigate('/documents/review', { replace: true });
  }, [navigate, leaveGuard]);

  if (projectsQuery.isPending || (versionsQuery.isPending && project)) {
    return null;
  }
  const listError = projectsQuery.error ?? versionsQuery.error;
  if (listError) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
        <p className="text-sm text-fg-sub">{getErrorMessage(listError)}</p>
        <Button
          variant="outline"
          onClick={() =>
            void (projectsQuery.isError
              ? projectsQuery.refetch()
              : versionsQuery.refetch())
          }
        >
          다시 시도
        </Button>
      </div>
    );
  }
  // 올린 기획서가 없으면 첫 기획서 올리기로
  if (!project || (!fromLabel && !latest)) {
    return <Navigate to={documentUploadPath(project)} replace />;
  }

  if (!fromLabel) return null;

  return (
    <>
      <UploadFlow
        server={server}
        newVersion={{
          fromLabel,
          toLabel: nextMajorLabel(fromLabel),
          onCancel: () => navigate('/documents/review'),
        }}
        onAnalyzed={handleAnalyzed}
        onLeaveStateChange={leaveGuard.setLeaveState}
      />
      {leaveGuard.dialog}
    </>
  );
};

export default DocumentNewVersionPage;
