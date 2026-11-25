import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useBlocker, useNavigate, useSearchParams } from 'react-router';

import UploadFlow from '@/components/document/UploadFlow';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useMember } from '@/features/auth/member';
import {
  useCreateProject,
  useReplaceFile,
  useStartAnalysis,
} from '@/features/document/hooks';
import {
  useCurrentProject,
  useProjectsWithHidden,
} from '@/features/team/hooks';

import type { UploadServer } from '@/components/document/UploadFlow';

const sameName = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

// 03 기획서 올리기 (03a~03g). 기획 직무 + 관리자 전용
const DocumentUploadPage = () => {
  const navigate = useNavigate();
  const { team } = useMember();
  // 숨긴 프로젝트도 같은 이름이면 막음 (서버 기준과 같게)
  const projectsQuery = useProjectsWithHidden(team.teamId);
  const { mutateAsync: createProject } = useCreateProject();
  const { mutateAsync: replaceFile } = useReplaceFile();
  const { mutateAsync: startAnalysis } = useStartAnalysis();
  // 처음 올릴 때 만든 프로젝트 (다시 올리기 · 분석 시작에 씀)
  // ?resume=버전: 올려 두고 분석을 시작하지 않은 지금 프로젝트의 버전을 추출 확인부터 이어서
  const [searchParams] = useSearchParams();
  const { project } = useCurrentProject();
  const resumeParam = Number(searchParams.get('resume'));
  const resumeVersionId =
    Number.isInteger(resumeParam) && resumeParam > 0 && project
      ? resumeParam
      : undefined;
  const projectIdRef = useRef<number | null>(null);
  // 이어서 하면 지금 프로젝트, 아니면 처음 올릴 때 만든 프로젝트
  const resumeProjectId =
    resumeVersionId !== undefined ? (project?.projectId ?? null) : null;

  // 같은 팀에 같은 이름의 프로젝트가 있는지 (TC-18). 이름 칸에서 막음, 서버도 409로 막음
  const isNameTaken = useCallback(
    (name: string) =>
      (projectsQuery.data ?? []).some((project) =>
        sameName(project.name, name),
      ),
    [projectsQuery.data],
  );

  const server = useMemo<UploadServer>(
    () => ({
      upload: async ({ name, file, text }, versionId) => {
        if (versionId !== null) {
          return replaceFile({ versionId, file, text });
        }
        const created = await createProject({
          teamId: team.teamId,
          name,
          file,
          text,
        });
        projectIdRef.current = created.projectId;
        return created;
      },
      analyze: async (versionId, extractResult) => {
        const projectId = projectIdRef.current ?? resumeProjectId;
        if (projectId === null) return;
        await startAnalysis({
          projectId,
          versionId,
          extractResult,
        });
      },
    }),
    [createProject, replaceFile, startAnalysis, team.teamId, resumeProjectId],
  );
  // 올려서 프로젝트가 생겼는데 분석을 시작하지 않고 떠나면 한 번 알림 (상황 3~8). 원문 검토에서 이어서 할 수 있음
  const [isUnanalyzed, setIsUnanalyzed] = useState(false);
  const isAnalysisStartedRef = useRef(false);
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      isUnanalyzed &&
      !isAnalysisStartedRef.current &&
      currentLocation.pathname !== nextLocation.pathname,
  );
  useEffect(() => {
    if (!isUnanalyzed) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [isUnanalyzed]);

  // 올리기 화면을 기록에서 바꿔 뒤로가기로 빈 올리기 화면에 다시 오지 않게 (같은 기획서로 프로젝트가 또 생기지 않게)
  const handleAnalyzed = useCallback(() => {
    // 분석을 시작해 원문 검토로 가는 건 막지 않음 (상태가 바뀌기 전에 바로 이동하므로 ref로)
    isAnalysisStartedRef.current = true;
    navigate('/documents/review', { replace: true });
  }, [navigate]);

  return (
    <>
      <UploadFlow
        server={server}
        onAnalyzed={handleAnalyzed}
        isNameTaken={isNameTaken}
        resumeVersionId={resumeVersionId}
        // 이어서 하는 버전이 바뀌면 처음부터 다시 그림
        key={resumeVersionId ?? 'new'}
        onUnanalyzedChange={setIsUnanalyzed}
      />
      <ConfirmDialog
        isOpen={blocker.state === 'blocked'}
        title="아직 AI 분석을 시작하지 않았어요"
        description="기획서는 프로젝트에 저장됐어요. 나가도 원문 검토에서 분석을 이어서 시작할 수 있어요."
        confirmLabel="나가기"
        cancelLabel="계속 확인하기"
        onConfirm={() => blocker.proceed?.()}
        onCancel={() => blocker.reset?.()}
      />
    </>
  );
};

export default DocumentUploadPage;
