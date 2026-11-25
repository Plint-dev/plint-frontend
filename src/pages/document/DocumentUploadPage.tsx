import { useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router';

import UploadFlow from '@/components/document/UploadFlow';
import { useMember } from '@/features/auth/member';
import {
  useCreateProject,
  useReplaceFile,
  useStartAnalysis,
} from '@/features/document/hooks';
import { useProjectsWithHidden } from '@/features/team/hooks';
import { useTeamStore } from '@/store/teamStore';

import type {
  SameNameProject,
  UploadServer,
} from '@/components/document/UploadFlow';

const sameName = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

// 03 기획서 올리기 (03a~03g). 기획 직무 + 관리자 전용
const DocumentUploadPage = () => {
  const navigate = useNavigate();
  const { team } = useMember();
  const setCurrentProjectId = useTeamStore(
    (state) => state.setCurrentProjectId,
  );
  // 숨긴 프로젝트도 같은 이름이면 막음 (서버 기준과 같게)
  const projectsQuery = useProjectsWithHidden(team.teamId);
  const { mutateAsync: createProject } = useCreateProject();
  const { mutateAsync: replaceFile } = useReplaceFile();
  const { mutateAsync: startAnalysis } = useStartAnalysis();
  // 처음 올릴 때 만든 프로젝트 (다시 올리기 · 분석 시작에 씀)
  const projectIdRef = useRef<number | null>(null);

  // 같은 팀에 같은 이름의 프로젝트 (TC-18). 이름 칸에서 막음, 서버도 409로 막음
  const findSameName = useCallback(
    (name: string): SameNameProject | null => {
      const existing = (projectsQuery.data ?? []).find((project) =>
        sameName(project.name, name),
      );
      return existing
        ? {
            projectId: existing.projectId,
            name: existing.name,
            hidden: Boolean(existing.hidden),
          }
        : null;
    },
    [projectsQuery.data],
  );

  // 숨긴 프로젝트는 프로젝트 관리에서 다시 보이게, 아니면 그 프로젝트 원문 검토로
  const openProject = (project: SameNameProject) => {
    if (project.hidden) {
      navigate('/projects');
      return;
    }
    setCurrentProjectId(project.projectId);
    navigate('/documents/review');
  };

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
        if (projectIdRef.current === null) return;
        await startAnalysis({
          projectId: projectIdRef.current,
          versionId,
          extractResult,
        });
      },
    }),
    [createProject, replaceFile, startAnalysis, team.teamId],
  );
  // 올리기 화면을 기록에서 바꿔 뒤로가기로 빈 올리기 화면에 다시 오지 않게 (같은 기획서로 프로젝트가 또 생기지 않게)
  const handleAnalyzed = useCallback(
    () => navigate('/documents/review', { replace: true }),
    [navigate],
  );

  return (
    <UploadFlow
      server={server}
      onAnalyzed={handleAnalyzed}
      findSameName={findSameName}
      onOpenProject={openProject}
    />
  );
};

export default DocumentUploadPage;
