import { authApi } from '@/features/auth/api';
import { toApiError } from '@/lib/apiError';
import { refreshAccessToken } from '@/lib/axios';
import { useAuthStore } from '@/store/authStore';

const RETRY_DELAY_MS = 1000;

// 재발급(AUTH-07): 401(쿠키 없음 · 만료)이면 바로 실패, 네트워크 · 5xx처럼 잠깐 실패면 한 번 더
const refreshWithRetry = async () => {
  try {
    return await refreshAccessToken();
  } catch (error) {
    if (toApiError(error).status === 401) throw error;
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    return refreshAccessToken();
  }
};

// 내 정보(AUTH-09)를 못 받아도 로그인은 유지 (이메일 표시만 비어 있음)
export const loadMe = () =>
  authApi
    .getMe()
    .then(({ id, name, email }) =>
      useAuthStore.getState().setUser({ id, name, email }),
    )
    .catch(() => undefined);

// Refresh 쿠키로 로그인 상태를 되살림. 재발급이 끝내 실패하면 비로그인으로 정리하고 false
// 내 정보를 받는 사이 세션이 끝나 토큰이 지워졌어도 false
export const restoreSession = async () => {
  try {
    await refreshWithRetry();
  } catch {
    useAuthStore.getState().clearAccessToken();
    return false;
  }
  await loadMe();
  return Boolean(useAuthStore.getState().accessToken);
};
