import { useCallback } from 'react';
import { useNavigate } from 'react-router';

import UploadFlow from '@/components/document/UploadFlow';
import { useMember } from '@/features/auth/member';
import { useCreateProject } from '@/features/document/hooks';

import type { UploadInput } from '@/components/document/UploadFlow';

// 03 기획서 올리기 (03a~03g). 기획 직무 + 관리자 전용
const DocumentUploadPage = () => {
  const navigate = useNavigate();
  const { team } = useMember();
  const { mutateAsync: createProject } = useCreateProject();

  const handleUpload = useCallback(
    async (input: UploadInput) =>
      (await createProject({ teamId: team.teamId, ...input })).next,
    [createProject, team.teamId],
  );
  const handleAnalyzed = useCallback(
    () => navigate('/documents/review'),
    [navigate],
  );

  return <UploadFlow onUpload={handleUpload} onAnalyzed={handleAnalyzed} />;
};

export default DocumentUploadPage;
