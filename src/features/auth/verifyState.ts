import { isApiError } from '@/lib/apiError';

import type {
  EmailCodeSendRequest,
  EmailCodeSendResponse,
} from '@/features/auth/types';

// 코드를 다시 보낼 수 있는 간격 · 코드 유효 시간 (백엔드 AUTH-01 기준)
export const RESEND_COOLDOWN_SEC = 60;
const CODE_TTL_SEC = 600;

// 메일 인증 화면(/signup/verify)으로 넘기는 값. 새로고침해도 남은 시간이 맞도록 시각으로 둠
// 비밀번호는 브라우저 기록에 남지 않게 여기 두지 않음 (signupStore)
export interface EmailVerifyState {
  email: string;
  inviteCode: string | null;
  // 코드 만료 시각. 메일 발송이 실패하면 null
  expiresAt: number | null;
  // 코드 다시 받기가 가능해지는 시각
  resendAt: number;
}

type SendEmailCode = (
  body: EmailCodeSendRequest,
) => Promise<EmailCodeSendResponse>;

// 인증 코드를 보내고 그 결과로 시각을 계산. 실패하면 expiresAt을 null로 두고 화면에서 다시 받기
export const sendCodeTimes = async (
  email: string,
  send: SendEmailCode,
): Promise<Pick<EmailVerifyState, 'expiresAt' | 'resendAt'>> => {
  const sentAt = Date.now();
  try {
    const { expiresInSec } = await send({ email, purpose: 'SIGNUP' });
    return {
      expiresAt: sentAt + expiresInSec * 1000,
      resendAt: sentAt + RESEND_COOLDOWN_SEC * 1000,
    };
  } catch (error) {
    // 1분 안에 이미 보낸 코드가 있음 → 그 코드를 쓰면 됨 (남은 시간은 넉넉히 1분 빼서 표시)
    if (isApiError(error, 'AUTH_429_TOO_MANY_REQUESTS')) {
      return {
        expiresAt: sentAt + (CODE_TTL_SEC - RESEND_COOLDOWN_SEC) * 1000,
        resendAt: sentAt + RESEND_COOLDOWN_SEC * 1000,
      };
    }
    return { expiresAt: null, resendAt: 0 };
  }
};

export const createVerifyState = async (
  email: string,
  inviteCode: string | null,
  send: SendEmailCode,
): Promise<EmailVerifyState> => ({
  email,
  inviteCode,
  ...(await sendCodeTimes(email, send)),
});
