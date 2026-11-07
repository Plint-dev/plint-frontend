import {
  MutationCache,
  QueryCache,
  QueryClient,
  hashKey,
} from '@tanstack/react-query';

import { authKeys } from '@/features/auth/hooks';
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

// 403이면 내 정보를 다시 불러오므로, 내 정보 요청 자체의 403은 빼서 반복되지 않게 함
const ME_QUERY_HASH = hashKey(authKeys.me());

export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      if (query.queryHash !== ME_QUERY_HASH) handleError(error);
    },
  }),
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
