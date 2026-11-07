import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query';

import { isApiError } from '@/lib/apiError';

const MAX_RETRY = 2;

// 권한이 없다는 응답(COMMON_403_FORBIDDEN)은 화면과 상관없이 같은 방식으로 처리 (App에서 등록)
let onForbidden: () => void = () => {};

export const setForbiddenHandler = (handler: () => void) => {
  onForbidden = handler;
};

const handleError = (error: unknown) => {
  if (isApiError(error, 'COMMON_403_FORBIDDEN')) onForbidden();
};

export const queryClient = new QueryClient({
  queryCache: new QueryCache({ onError: handleError }),
  mutationCache: new MutationCache({ onError: handleError }),
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      refetchOnWindowFocus: false,
      // 4xx는 다시 불러도 같은 결과라 재시도하지 않음 (네트워크 · 5xx만)
      retry: (failureCount, error) => {
        if (isApiError(error) && error.status >= 400 && error.status < 500)
          return false;
        return failureCount < MAX_RETRY;
      },
    },
    mutations: {
      retry: false,
    },
  },
});
