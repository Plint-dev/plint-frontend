import { QueryClient } from '@tanstack/react-query';

import { isApiError } from '@/lib/apiError';

const MAX_RETRY = 2;

export const queryClient = new QueryClient({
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
