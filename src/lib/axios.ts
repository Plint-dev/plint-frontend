import axios from 'axios';

import { ApiError, toApiError } from '@/lib/apiError';
import { useAuthStore } from '@/store/authStore';

import type { ApiResponse } from '@/types/api';
import type { AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios';

export const API_BASE_URL = `${import.meta.env.VITE_API_BASE_URL ?? ''}/api/v1`;

const TOKEN_EXPIRED_CODE = 'AUTH_401_TOKEN_EXPIRED';
const REFRESH_URL = '/auth/refresh';

// Refresh Token은 httpOnly 쿠키라 모든 요청에 쿠키를 같이 보낸다
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

// 재발급용은 인터셉터를 거치지 않는 별도 인스턴스 (재발급 401이 다시 재발급을 부르지 않게)
const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

// 재발급까지 실패했을 때 할 일 (로그인 화면 이동). router를 직접 import하면 순환 참조가 생겨 App에서 등록
let onSessionExpired: () => void = () => {};

export const setSessionExpiredHandler = (handler: () => void) => {
  onSessionExpired = handler;
};

// 여러 요청이 동시에 만료돼도 재발급은 한 번만 보내고 나머지는 같은 결과를 기다린다
let refreshPromise: Promise<string> | null = null;

export const refreshAccessToken = (): Promise<string> => {
  refreshPromise ??= refreshClient
    .post<ApiResponse<{ accessToken: string }>>(REFRESH_URL)
    .then(({ data }) => {
      useAuthStore.getState().setAccessToken(data.data.accessToken);
      return data.data.accessToken;
    })
    .catch((error: unknown) => {
      throw toApiError(error);
    })
    .finally(() => {
      refreshPromise = null;
    });
  return refreshPromise;
};

apiClient.interceptors.request.use((config) => {
  const { accessToken } = useAuthStore.getState();
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  return config;
});

interface RetryConfig extends InternalAxiosRequestConfig {
  _reusedToken?: boolean; // 다른 요청이 받아 둔 새 토큰으로 다시 보냄
  _refreshed?: boolean; // 이 요청이 재발급까지 함
}

apiClient.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    const apiError = toApiError(error);
    const config = axios.isAxiosError(error)
      ? (error.config as RetryConfig | undefined)
      : undefined;

    if (apiError.code !== TOKEN_EXPIRED_CODE || !config || config._refreshed) {
      throw apiError;
    }

    // 다른 요청이 이미 재발급을 끝냈으면(보낸 토큰 ≠ 지금 토큰) 재발급 없이 지금 토큰으로 다시 보냄
    // 그 토큰도 만료면 다음 401에서 재발급
    const currentToken = useAuthStore.getState().accessToken;
    const canReuseToken =
      !config._reusedToken &&
      currentToken !== null &&
      config.headers.Authorization !== `Bearer ${currentToken}`;

    let accessToken: string;
    if (canReuseToken) {
      config._reusedToken = true;
      accessToken = currentToken;
    } else {
      config._refreshed = true;
      try {
        accessToken = await refreshAccessToken();
      } catch (refreshError) {
        const finalError = toApiError(refreshError);
        // 재발급이 401이면(AUTH_401_REFRESH_EXPIRED 등) 로그인부터 다시
        if (finalError.status === 401) {
          useAuthStore.getState().clearAccessToken();
          onSessionExpired();
        }
        throw finalError;
      }
    }

    config.headers.Authorization = `Bearer ${accessToken}`;
    return apiClient(config);
  },
);

// 공통 응답에서 data만 꺼내 돌려준다. 실패는 ApiError로 throw
const unwrap = async <T>(
  request: Promise<{ data: ApiResponse<T> }>,
): Promise<T> => {
  const { data } = await request;
  if (!data.success) throw new ApiError(200, data.code, data.message);
  return data.data;
};

export const http = {
  get: <T>(url: string, config?: AxiosRequestConfig) =>
    unwrap<T>(apiClient.get<ApiResponse<T>>(url, config)),
  post: <T>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
    unwrap<T>(apiClient.post<ApiResponse<T>>(url, body, config)),
  put: <T>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
    unwrap<T>(apiClient.put<ApiResponse<T>>(url, body, config)),
  patch: <T>(url: string, body?: unknown, config?: AxiosRequestConfig) =>
    unwrap<T>(apiClient.patch<ApiResponse<T>>(url, body, config)),
  delete: <T>(url: string, config?: AxiosRequestConfig) =>
    unwrap<T>(apiClient.delete<ApiResponse<T>>(url, config)),
};
