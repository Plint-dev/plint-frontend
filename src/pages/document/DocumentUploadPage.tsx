import { useCallback, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';

import UploadFlow from '@/components/document/UploadFlow';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useMember } from '@/features/auth/member';
import {
  useCreateProject,
  useReplaceFile,
  useStartAnalysis,
} from '@/features/document/hooks';
import { useProjects } from '@/features/team/hooks';
import { useTeamStore } from '@/store/teamStore';

import type { UploadServer } from '@/components/document/UploadFlow';

interface DuplicateCheck {
  projectId: number;
  name: string;
  // 올리기를 이어 갈지 (새로 만들기 true · 취소 · 기존 프로젝트로 가기 false)
  resolve: (isConfirmed: boolean) => void;
}

const sameName = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

// 03 기획서 올리기 (03a~03g). 기획 직무 + 관리자 전용
const DocumentUploadPage = () => {
  const navigate = useNavigate();
  const { team } = useMember();
  const setCurrentProjectId = useTeamStore(
    (state) => state.setCurrentProjectId,
  );
  const projectsQuery = useProjects(team.teamId);
  const { mutateAsync: createProject } = useCreateProject();
  const { mutateAsync: replaceFile } = useReplaceFile();
  const { mutateAsync: startAnalysis } = useStartAnalysis();
  // 처음 올릴 때 만든 프로젝트 (다시 올리기 · 분석 시작에 씀)
  const projectIdRef = useRef<number | null>(null);
  const [duplicate, setDuplicate] = useState<DuplicateCheck | null>(null);

  // 같은 팀에 같은 이름의 프로젝트가 있으면 새로 만들기 전에 물어봄 (뒤로가기 · 다시 들어와 같은 기획서를 또 올리는 경우)
  const beforeCreate = useCallback(
    (name: string) => {
      const existing = (projectsQuery.data ?? []).find((project) =>
        sameName(project.name, name),
      );
      if (!existing) return Promise.resolve(true);
      return new Promise<boolean>((resolve) =>
        setDuplicate({
          projectId: existing.projectId,
          name: existing.name,
          resolve,
        }),
      );
    },
    [projectsQuery.data],
  );

  const closeDuplicate = (isConfirmed: boolean) => {
    duplicate?.resolve(isConfirmed);
    setDuplicate(null);
  };

  const goToExisting = () => {
    if (!duplicate) return;
    setCurrentProjectId(duplicate.projectId);
    closeDuplicate(false);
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
    <>
      <UploadFlow
        server={server}
        onAnalyzed={handleAnalyzed}
        beforeCreate={beforeCreate}
      />
      <ConfirmDialog
        isOpen={duplicate !== null}
        title={`'${duplicate?.name ?? ''}' 프로젝트가 이미 있어요`}
        description="새로 만들면 같은 이름의 프로젝트가 하나 더 생겨요. 기획서를 고쳤다면 기존 프로젝트에서 새 버전으로 올려 주세요."
        confirmLabel="새로 만들기"
        onConfirm={() => closeDuplicate(true)}
        onCancel={() => closeDuplicate(false)}
      >
        <button
          type="button"
          onClick={goToExisting}
          className="cursor-pointer self-start text-sm leading-normal font-medium text-primary hover:underline"
        >
          기존 프로젝트로 가기
        </button>
      </ConfirmDialog>
    </>
  );
};

export default DocumentUploadPage;
