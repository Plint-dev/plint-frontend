import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';

import AuthCard from '@/components/auth/AuthCard';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import PasswordInput from '@/components/ui/PasswordInput';
import useToast from '@/components/ui/useToast';
import { useSendEmailCode, useVerifyEmail } from '@/features/auth/hooks';
import { getPathAfterLogin } from '@/features/auth/session';
import { useSignupStore } from '@/features/auth/signupStore';
import { RESEND_COOLDOWN_SEC } from '@/features/auth/verifyState';
import { getErrorMessage, isApiError } from '@/lib/apiError';

import type { EmailVerifyState } from '@/features/auth/verifyState';

const CODE_LENGTH = 6;

const CODE_EXPIRED_MESSAGE =
  '인증 코드가 만료되었습니다. 코드를 다시 받아 주세요.';
const MAIL_SEND_FAILED_MESSAGE =
  '인증 메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.';
const PASSWORD_MISMATCH_MESSAGE =
  '가입할 때 입력한 비밀번호와 다릅니다. 다시 가입해 주세요.';

const VERIFY_ERROR_MESSAGES = {
  AUTH_400_CODE_INVALID: '인증 코드가 맞지 않습니다.',
};
const RESEND_ERROR_MESSAGES = {
  AUTH_429_TOO_MANY_REQUESTS: '잠시 후 다시 시도해 주세요.',
  AUTH_503_MAIL_SEND_FAILED: MAIL_SEND_FAILED_MESSAGE,
};

const formatTime = (totalSec: number) => {
  const sec = Math.max(totalSec, 0);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
};

// 01b · 01c 가입 → 메일 인증 코드 입력 (Figma 시안 없음)
const EmailVerifyPage = () => {
  const { state } = useLocation() as { state: EmailVerifyState | null };
  const navigate = useNavigate();
  const { showToast } = useToast();
  const verifyEmail = useVerifyEmail();
  const sendEmailCode = useSendEmailCode();

  // 가입 화면에서 들고 온 비밀번호. 새로고침 등으로 잃으면 여기서 다시 입력받음
  const savedPassword = useSignupStore((store) =>
    store.email === state?.email ? store.password : null,
  );
  const [password, setPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string>();

  const [now, setNow] = useState(() => Date.now());
  const [code, setCode] = useState('');
  // 서버가 만료라고 한 코드 (시간이 지났거나 5번 틀림)
  const [isRejectedCode, setIsRejectedCode] = useState(false);
  const [error, setError] = useState<string>();

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!state?.email) return <Navigate to="/signup" replace />;

  const { email, inviteCode, expiresAt, resendAt } = state;
  const needsPassword = !savedPassword;

  const remainingSec =
    expiresAt === null ? 0 : Math.ceil((expiresAt - now) / 1000);
  const resendWaitSec = Math.ceil((resendAt - now) / 1000);
  const isCodeExpired =
    expiresAt !== null && (remainingSec <= 0 || isRejectedCode);
  // 발송 실패는 다시 받기에 성공할 때까지 계속 보여 줌 (입력해도 사라지지 않음)
  const visibleError =
    expiresAt === null
      ? MAIL_SEND_FAILED_MESSAGE
      : isCodeExpired
        ? CODE_EXPIRED_MESSAGE
        : error;

  const backToSignup = (message: string) => {
    useSignupStore.getState().clear();
    showToast({ type: 'error', message });
    const query = inviteCode ? `?invite=${encodeURIComponent(inviteCode)}` : '';
    navigate(`/signup${query}`, { replace: true });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const verifyPassword = savedPassword ?? password;
    if (!verifyPassword) {
      setPasswordError('가입할 때 입력한 비밀번호를 입력해 주세요.');
      return;
    }
    verifyEmail.mutate(
      { email, code, password: verifyPassword, purpose: 'SIGNUP' },
      {
        onSuccess: ({ next }) => {
          useSignupStore.getState().clear();
          navigate(getPathAfterLogin(next), { replace: true });
        },
        onError: (verifyError) => {
          if (isApiError(verifyError, 'AUTH_410_CODE_EXPIRED')) {
            setIsRejectedCode(true);
          } else if (isApiError(verifyError, 'AUTH_400_PASSWORD_MISMATCH')) {
            backToSignup(PASSWORD_MISMATCH_MESSAGE);
          } else if (isApiError(verifyError, 'AUTH_404_USER_NOT_FOUND')) {
            backToSignup(getErrorMessage(verifyError));
          } else if (isApiError(verifyError, 'AUTH_400_PASSWORD_TOO_LONG')) {
            setPasswordError(getErrorMessage(verifyError));
          } else {
            setError(getErrorMessage(verifyError, VERIFY_ERROR_MESSAGES));
          }
        },
      },
    );
  };

  const handleResend = () => {
    sendEmailCode.mutate(
      { email, purpose: 'SIGNUP' },
      {
        onSuccess: ({ expiresInSec }) => {
          const sentAt = Date.now();
          const nextState: EmailVerifyState = {
            ...state,
            expiresAt: sentAt + expiresInSec * 1000,
            resendAt: sentAt + RESEND_COOLDOWN_SEC * 1000,
          };
          navigate('/signup/verify', { replace: true, state: nextState });
          setNow(sentAt);
          setCode('');
          setIsRejectedCode(false);
          setError(undefined);
          showToast({ message: '인증 코드를 다시 보냈어요.' });
        },
        onError: (sendError) => {
          // 이미 인증을 마친 계정이면 로그인하면 됨
          if (isApiError(sendError, 'AUTH_409_EMAIL_ALREADY_VERIFIED')) {
            showToast({ message: getErrorMessage(sendError) });
            navigate('/login', { replace: true });
            return;
          }
          setError(getErrorMessage(sendError, RESEND_ERROR_MESSAGES));
        },
      },
    );
  };

  return (
    <AuthCard title="메일 인증">
      <p className="text-sm leading-normal text-fg-sub">
        <span className="font-medium break-all text-fg">{email}</span> 주소로{' '}
        {CODE_LENGTH}자리 인증 코드를 보냈어요.
      </p>

      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          variant="filled"
          label="인증 코드"
          placeholder={`${CODE_LENGTH}자리 숫자`}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={CODE_LENGTH}
          value={code}
          onChange={(event) => {
            setCode(event.target.value.replace(/\D/g, ''));
            // 다시 받기 실패 문구는 다시 받을 때까지 남김
            setError((prev) =>
              prev === MAIL_SEND_FAILED_MESSAGE ? prev : undefined,
            );
          }}
          hint={
            expiresAt === null
              ? undefined
              : `남은 시간 ${formatTime(remainingSec)}`
          }
          error={visibleError}
        />
        {needsPassword && (
          <PasswordInput
            variant="filled"
            label="비밀번호"
            placeholder="가입할 때 입력한 비밀번호"
            autoComplete="current-password"
            value={password}
            onChange={(event) => {
              setPassword(event.target.value);
              setPasswordError(undefined);
            }}
            error={passwordError}
          />
        )}
        <Button
          type="submit"
          size="lg"
          className="w-full"
          isLoading={verifyEmail.isPending}
          disabled={
            code.length !== CODE_LENGTH || isCodeExpired || expiresAt === null
          }
        >
          인증하기
        </Button>
      </form>

      <div className="flex flex-col items-center gap-1.5 text-[13px] leading-normal">
        <p className="flex items-center gap-1.5">
          <span className="text-fg-sub">메일을 받지 못했나요?</span>
          <button
            type="button"
            onClick={handleResend}
            disabled={resendWaitSec > 0 || sendEmailCode.isPending}
            className="cursor-pointer font-medium text-primary disabled:cursor-not-allowed disabled:text-fg-disabled"
          >
            코드 다시 받기
            {resendWaitSec > 0 && ` (${formatTime(resendWaitSec)})`}
          </button>
        </p>
        <p className="text-xs text-fg-sub">
          메일이 오지 않으면 스팸함을 확인해 주세요.
        </p>
      </div>
    </AuthCard>
  );
};

export default EmailVerifyPage;
