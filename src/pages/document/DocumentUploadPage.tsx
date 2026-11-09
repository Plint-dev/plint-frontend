import { useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router';

import UploadFlow from '@/components/document/UploadFlow';
import { useMember } from '@/features/auth/member';
import {
  useCreateProject,
  useReplaceFile,
  useStartAnalysis,
} from '@/features/document/hooks';

import type { UploadServer } from '@/components/document/UploadFlow';

// 03 기획서 올리기 (03a~03g). 기획 직무 + 관리자 전용
const DocumentUploadPage = () => {
  const navigate = useNavigate();
  const { team } = useMember();
  const { mutateAsync: createProject } = useCreateProject();
  const { mutateAsync: replaceFile } = useReplaceFile();
  const { mutateAsync: startAnalysis } = useStartAnalysis();
  // 처음 올릴 때 만든 프로젝트 (다시 올리기 · 분석 시작에 씀)
  const projectIdRef = useRef<number | null>(null);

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
  const handleAnalyzed = useCallback(
    () => navigate('/documents/review'),
    [navigate],
  );

  return <UploadFlow server={server} onAnalyzed={handleAnalyzed} />;
};

export default DocumentUploadPage;
