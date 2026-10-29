import { useCallback } from 'react';
import { useNavigate } from 'react-router';

import UploadFlow from '@/components/document/UploadFlow';

// 03 기획서 올리기 (03a~03g). 기획 직무 + 관리자 전용
const DocumentUploadPage = () => {
  const navigate = useNavigate();
  const handleAnalyzed = useCallback(
    () => navigate('/documents/review'),
    [navigate],
  );

  return <UploadFlow onAnalyzed={handleAnalyzed} />;
};

export default DocumentUploadPage;
