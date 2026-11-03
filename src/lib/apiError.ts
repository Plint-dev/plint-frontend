import axios from 'axios';

import type { ApiResponse } from '@/types/api';

// 서버 에러 코드 `영역_상태코드_이유` (예: ISSUE_409_ALREADY_DECIDED)
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

export const NETWORK_ERROR_CODE = 'NETWORK_ERROR';
const NETWORK_ERROR_MESSAGE =
  '서버에 연결하지 못했습니다. 잠시 후 다시 시도해 주세요.';

export const toApiError = (error: unknown): ApiError => {
  if (error instanceof ApiError) return error;

  if (axios.isAxiosError<ApiResponse<null>>(error)) {
    const body = error.response?.data;
    if (error.response && body?.code) {
      return new ApiError(error.response.status, body.code, body.message);
    }
    return new ApiError(
      error.response?.status ?? 0,
      NETWORK_ERROR_CODE,
      NETWORK_ERROR_MESSAGE,
    );
  }

  return new ApiError(0, NETWORK_ERROR_CODE, NETWORK_ERROR_MESSAGE);
};

export const isApiError = (error: unknown, code?: string): error is ApiError =>
  error instanceof ApiError && (code === undefined || error.code === code);

// 화면마다 에러 코드별 문구를 넘기고, 없는 코드는 서버 message를 그대로 보여 준다
export const getErrorMessage = (
  error: unknown,
  messages: Partial<Record<string, string>> = {},
): string => {
  const apiError = toApiError(error);
  return messages[apiError.code] ?? apiError.message;
};
