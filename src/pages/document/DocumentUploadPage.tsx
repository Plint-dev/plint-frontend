import { useCallback, useMemo, useRef, useState } from 'react';
import { Navigate, useNavigate, useSearchParams } from 'react-router';

import UploadFlow from '@/components/document/UploadFlow';
import useUploadLeaveGuard from '@/components/document/useUploadLeaveGuard';
import Button from '@/components/ui/Button';
import useToast from '@/components/ui/useToast';
import { useMember } from '@/features/auth/member';
import {
  useCreateProject,
  useReplaceFile,
  useStartAnalysis,
  useUploadVersion,
} from '@/features/document/hooks';
import {
  useCreateEmptyProject,
  useCurrentProject,
  useManageProject,
  useProjectsWithHidden,
} from '@/features/team/hooks';
import { getErrorMessage, isApiError } from '@/lib/apiError';
import { UPLOAD_PROJECT_PARAM } from '@/lib/documentUploadPath';
import { useTeamStore } from '@/store/teamStore';

import type { UploadServer } from '@/components/document/UploadFlow';
import type { ProjectSummary } from '@/features/team/types';

const sameName = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

// 03 기획서 올리기 (03a~03g). 기획 직무 + 관리자 전용
const DocumentUploadPage = () => {
  const navigate = useNavigate();
  const { team } = useMember();
  // 숨긴 프로젝트도 같은 이름이면 막음 (서버 기준과 같게)
  const projectsQuery = useProjectsWithHidden(team.teamId);
  const { showToast } = useToast();
  const createEmptyProject = useCreateEmptyProject(team.teamId);
  const { mutateAsync: manageProject } = useManageProject(team.teamId);
  const { mutateAsync: createProject } = useCreateProject();
  const { mutateAsync: uploadVersion } = useUploadVersion();
  const { mutateAsync: replaceFile } = useReplaceFile();
  const { mutateAsync: startAnalysis } = useStartAnalysis();
  // 처음 올릴 때 만든 프로젝트 (다시 올리기 · 분석 시작에 씀)
  // ?resume=버전: 올려 두고 분석을 시작하지 않은 지금 프로젝트의 버전을 추출 확인부터 이어서
  const [searchParams] = useSearchParams();
  const {
    projectsQuery: teamProjectsQuery,
    projects,
    project,
  } = useCurrentProject();
  const resumeParam = Number(searchParams.get('resume'));
  const resumeVersionId =
    Number.isInteger(resumeParam) && resumeParam > 0 && project
      ? resumeParam
      : undefined;
  // ?project=번호: 기획서 없이 만든 프로젝트에 첫 기획서(v1)를 올림
  const targetParam =
    resumeParam > 0 ? null : searchParams.get(UPLOAD_PROJECT_PARAM);
  // 처음 확인한 프로젝트를 기억 (올린 뒤 목록에 v1이 생겨도 이 화면 그대로)
  const [target, setTarget] = useState<ProjectSummary | null>(null);
  const foundTarget =
    targetParam === null
      ? undefined
      : projects.find(
          (item) =>
            String(item.projectId) === targetParam && !item.latestVersion,
        );
  if (foundTarget && target?.projectId !== foundTarget.projectId) {
    setTarget(foundTarget);
  }
  const targetProject =
    target && String(target.projectId) === targetParam ? target : undefined;
  const targetProjectId = targetProject?.projectId;
  const targetProjectName = targetProject?.name;
  const projectIdRef = useRef<number | null>(null);
  // 이어서 하면 지금 프로젝트, 아니면 처음 올릴 때 만든 프로젝트
  const resumeProjectId =
    resumeVersionId !== undefined ? (project?.projectId ?? null) : null;

  // 같은 팀에 같은 이름의 프로젝트가 있는지 (TC-18). 이름 칸에서 막음, 서버도 409로 막음
  const isNameTaken = useCallback(
    (name: string) =>
      (projectsQuery.data ?? []).some(
        (project) =>
          project.projectId !== targetProjectId && sameName(project.name, name),
      ),
    [projectsQuery.data, targetProjectId],
  );

  const server = useMemo<UploadServer>(
    () => ({
      upload: async ({ name, file, text }, versionId) => {
        // 이미 있는 프로젝트의 이름을 고쳤으면 먼저 저장. 실패하면 기획서를 올리지 않음
        if (targetProjectId !== undefined && name !== targetProjectName) {
          await manageProject({
            action: 'RENAME',
            projectId: targetProjectId,
            name,
          });
          // 올리기만 실패해 다시 눌러도 이름을 또 저장하지 않게
          setTarget((current) => current && { ...current, name });
        }
        if (versionId !== null) {
          return replaceFile({ versionId, file, text });
        }
        if (targetProjectId !== undefined) {
          const uploaded = await uploadVersion({
            projectId: targetProjectId,
            file,
            text,
          });
          // 분석을 시작하면 이 프로젝트의 원문 검토로
          useTeamStore.getState().setCurrentProjectId(targetProjectId);
          projectIdRef.current = targetProjectId;
          return uploaded;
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
    [
      manageProject,
      createProject,
      uploadVersion,
      replaceFile,
      startAnalysis,
      team.teamId,
      targetProjectId,
      targetProjectName,
      resumeProjectId,
    ],
  );
  const leaveGuard = useUploadLeaveGuard('기획서');

  // 올리기 화면을 기록에서 바꿔 뒤로가기로 빈 올리기 화면에 다시 오지 않게 (같은 기획서로 프로젝트가 또 생기지 않게)
  const handleAnalyzed = useCallback(() => {
    // 분석을 시작해 원문 검토로 가는 건 막지 않음 (상태가 바뀌기 전에 바로 이동하므로 ref로)
    leaveGuard.markAnalysisStarted();
    navigate('/documents/review', { replace: true });
  }, [navigate, leaveGuard]);

  // 나중에 올리기: 이름만으로 만들고 그 프로젝트의 홈으로 (홈에서 기획서 올리기를 안내)
  const handleCreateLater = (name: string) => {
    if (createEmptyProject.isPending) return;
    createEmptyProject.mutate(name, {
      onSuccess: ({ projectId }) => {
        // 나중에 올리기로 정했으니 나가기 확인을 다시 묻지 않음
        leaveGuard.markAnalysisStarted();
        useTeamStore.getState().setCurrentProjectId(projectId);
        navigate('/', { replace: true });
      },
      onError: (error) => {
        // 권한 없음은 전체 처리(ForbiddenHandler)가 알림
        if (isApiError(error, 'COMMON_403_FORBIDDEN')) return;
        // 목록을 새로 받아 이름 칸에도 표시
        if (isApiError(error, 'PROJECT_409_NAME_DUPLICATED')) {
          void projectsQuery.refetch();
        }
        showToast({
          type: 'error',
          message: getErrorMessage(error, {
            PROJECT_409_NAME_DUPLICATED: '이미 있는 프로젝트 이름이에요.',
          }),
        });
      },
    });
  };

  if (targetParam !== null && !targetProject) {
    if (teamProjectsQuery.isPending || foundTarget) return null;
    if (teamProjectsQuery.isError) {
      return (
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
          <p className="text-sm text-fg-sub">
            {getErrorMessage(teamProjectsQuery.error)}
          </p>
          <Button
            variant="outline"
            onClick={() => void teamProjectsQuery.refetch()}
          >
            다시 시도
          </Button>
        </div>
      );
    }
    // 이미 기획서가 있거나 이 팀에 없는 프로젝트면 새 프로젝트가 생기지 않게 원문 검토로
    return <Navigate to="/documents/review" replace />;
  }

  return (
    <>
      <UploadFlow
        targetProjectName={targetProjectName}
        createLater={
          targetProject || resumeVersionId !== undefined
            ? undefined
            : {
                // 만든 뒤 홈으로 넘어갈 때까지 만드는 중으로 봄
                isPending:
                  createEmptyProject.isPending || createEmptyProject.isSuccess,
                onCreate: handleCreateLater,
              }
        }
        server={server}
        onAnalyzed={handleAnalyzed}
        isNameTaken={isNameTaken}
        resumeVersionId={resumeVersionId}
        // 이어서 하는 버전이 바뀌면 처음부터 다시 그림
        key={resumeVersionId ?? targetParam ?? 'new'}
        onLeaveStateChange={leaveGuard.setLeaveState}
      />
      {leaveGuard.dialog}
    </>
  );
};

export default DocumentUploadPage;
