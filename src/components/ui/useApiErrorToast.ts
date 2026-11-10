import { useCallback } from 'react';

import useToast from '@/components/ui/useToast';
import { getErrorMessage, isApiError } from '@/lib/apiError';

// 서버 요청 실패를 토스트로 알림. 권한 없음(403)은 전체 처리(ForbiddenHandler)가 알려서 건너뜀
const useApiErrorToast = () => {
  const { showToast } = useToast();
  return useCallback(
    (error: unknown) => {
      if (isApiError(error, 'COMMON_403_FORBIDDEN')) return;
      showToast({ type: 'error', message: getErrorMessage(error) });
    },
    [showToast],
  );
};

export default useApiErrorToast;
