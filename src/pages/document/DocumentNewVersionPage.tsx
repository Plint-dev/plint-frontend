import { useCallback } from 'react';
import { useNavigate } from 'react-router';

import UploadFlow from '@/components/document/UploadFlow';
import { MOCK_NEW_VERSION } from '@/mocks/review';

// 06a 새 버전 올리기 → 추출 결과 확인 → 원문 검토에서 새 버전 확인 (06b~06e)
// 기획 직무 + 관리자 전용
const DocumentNewVersionPage = () => {
  const navigate = useNavigate();
  const handleAnalyzed = useCallback(
    () => navigate('/documents/review', { state: { isNewVersion: true } }),
    [navigate],
  );

  return (
    <UploadFlow
      newVersion={{
        ...MOCK_NEW_VERSION,
        onCancel: () => navigate('/documents/review'),
      }}
      onAnalyzed={handleAnalyzed}
    />
  );
};

export default DocumentNewVersionPage;
