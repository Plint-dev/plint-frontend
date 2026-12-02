import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router';

import AuthCard from '@/components/auth/AuthCard';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import PasswordInput from '@/components/ui/PasswordInput';
import useToast from '@/components/ui/useToast';
import {
  useResetPassword,
  useSendPasswordResetCode,
} from '@/features/auth/hooks';
import { RESEND_COOLDOWN_SEC } from '@/features/auth/verifyState';
import {
  PASSWORD_PATTERN,
  PASSWORD_RULE_MESSAGE,
  stripFieldName,
} from '@/features/auth/passwordRule';
import { getErrorMessage, isApiError } from '@/lib/apiError';

const CODE_LENGTH = 6;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const CODE_EXPIRED_MESSAGE =
  '인증 코드가 만료되었습니다. 코드를 다시 받아 주세요.';

const SEND_ERROR_MESSAGES = {
  AUTH_429_TOO_MANY_REQUESTS: '잠시 후 다시 시도해 주세요.',
  AUTH_503_MAIL_SEND_FAILED:
    '메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.',
};
const RESET_ERROR_MESSAGES = {
  AUTH_400_CODE_INVALID: '인증 코드가 맞지 않습니다.',
};

interface FormErrors {
  code?: string;
  password?: string;
  passwordConfirm?: string;
}

// 로그인 화면에서 넘겨받은 이메일 · 재설정 뒤 로그인 화면에 넘기는 이메일
export interface PasswordResetLocationState {
  email?: string;
}

const formatTime = (totalSec: number) => {
  const sec = Math.max(totalSec, 0);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
};

// 01g · 01h 비밀번호 재설정
// 이메일 → 코드 받기 → 코드 + 새 비밀번호. 가입 여부는 알려 주지 않음 (AUTH-20)
const PasswordResetPage = () => {
  const { state } = useLocation() as {
    state: PasswordResetLocationState | null;
  };
  const navigate = useNavigate();
  const { showToast } = useToast();
  const sendCode = useSendPasswordResetCode();
  const resetPassword = useResetPassword();

  const [email, setEmail] = useState(state?.email ?? '');
  const [emailError, setEmailError] = useState<string>();
  // 코드를 보낸 이메일 · 시각. 없으면 1단계(이메일 입력)
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState(0);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());

  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  // 서버가 만료라고 한 코드 (시간이 지났거나 5번 틀림 · 이미 씀)
  const [isRejectedCode, setIsRejectedCode] = useState(false);

  useEffect(() => {
    if (!sentTo) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [sentTo]);

  const remainingSec = Math.ceil((expiresAt - now) / 1000);
  const resendWaitSec = Math.ceil((resendAt - now) / 1000);
  const isCodeExpired =
    Boolean(sentTo) && (remainingSec <= 0 || isRejectedCode);

  const requestCode = (target: string) => {
    sendCode.mutate(
      { email: target },
      {
        onSuccess: ({ expiresInSec }) => {
          const sentAt = Date.now();
          setSentTo(target);
          setExpiresAt(sentAt + expiresInSec * 1000);
          setResendAt(sentAt + RESEND_COOLDOWN_SEC * 1000);
          setNow(sentAt);
          setCode('');
          setIsRejectedCode(false);
          setErrors({});
          if (sentTo) showToast({ message: '인증 코드를 다시 보냈어요.' });
        },
        onError: (sendError) => {
          const message = getErrorMessage(sendError, SEND_ERROR_MESSAGES);
          if (sentTo) setErrors({ code: message });
          else setEmailError(message);
        },
      },
    );
  };

  const handleRequest = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = email.trim();
    if (!EMAIL_PATTERN.test(trimmed)) {
      setEmailError('이메일 주소를 확인해 주세요.');
      return;
    }
    requestCode(trimmed);
  };

  const handleReset = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!sentTo) return;
    const nextErrors: FormErrors = {};
    if (!PASSWORD_PATTERN.test(password))
      nextErrors.password = PASSWORD_RULE_MESSAGE;
    if (!passwordConfirm)
      nextErrors.passwordConfirm = '비밀번호를 한 번 더 입력해 주세요.';
    else if (passwordConfirm !== password)
      nextErrors.passwordConfirm = '비밀번호가 일치하지 않습니다.';
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    resetPassword.mutate(
      { email: sentTo, code, newPassword: password },
      {
        onSuccess: () => {
          showToast({
            message: '비밀번호를 바꿨어요. 새 비밀번호로 로그인해 주세요.',
          });
          const nextState: PasswordResetLocationState = { email: sentTo };
          navigate('/login', { replace: true, state: nextState });
        },
        onError: (resetError) => {
          if (isApiError(resetError, 'AUTH_410_CODE_EXPIRED')) {
            setIsRejectedCode(true);
          } else if (
            isApiError(resetError, 'AUTH_400_PASSWORD_TOO_LONG') ||
            isApiError(resetError, 'COMMON_400_VALIDATION')
          ) {
            setErrors({
              password: stripFieldName(getErrorMessage(resetError)),
            });
          } else {
            setErrors({
              code: getErrorMessage(resetError, RESET_ERROR_MESSAGES),
            });
          }
        },
      },
    );
  };

  const backToLogin = (
    <p className="flex justify-center text-[13px] leading-normal">
      <Link to="/login" className="font-medium text-primary">
        로그인으로 돌아가기
      </Link>
    </p>
  );

  if (!sentTo) {
    return (
      <AuthCard title="비밀번호 재설정">
        <p className="text-sm leading-normal text-fg-sub">
          가입한 이메일을 입력하면 비밀번호를 다시 정할 수 있는 인증 코드를 보내
          드려요.
        </p>
        <form
          noValidate
          onSubmit={handleRequest}
          className="flex flex-col gap-4"
        >
          <Input
            type="email"
            label="이메일"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => {
              setEmail(event.target.value);
              setEmailError(undefined);
            }}
            error={emailError}
          />
          <Button
            type="submit"
            size="lg"
            className="w-full"
            isLoading={sendCode.isPending}
          >
            인증 코드 받기
          </Button>
        </form>
        {backToLogin}
      </AuthCard>
    );
  }

  return (
    <AuthCard title="비밀번호 재설정">
      <p className="text-sm leading-normal text-fg-sub">
        <span className="font-medium break-all text-fg">{sentTo}</span>(으)로
        가입한 계정이 있으면 {CODE_LENGTH}자리 인증 코드를 보냈어요. Google로
        가입한 계정이면 Google 로그인 안내 메일을 보냈어요.
      </p>

      <form noValidate onSubmit={handleReset} className="flex flex-col gap-4">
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
            setErrors((prev) => ({ ...prev, code: undefined }));
          }}
          hint={`남은 시간 ${formatTime(remainingSec)}`}
          error={isCodeExpired ? CODE_EXPIRED_MESSAGE : errors.code}
        />
        <PasswordInput
          variant="filled"
          label="새 비밀번호"
          placeholder="8자 이상, 영문과 숫자"
          autoComplete="new-password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setErrors((prev) => ({ ...prev, password: undefined }));
          }}
          error={errors.password}
        />
        <PasswordInput
          variant="filled"
          label="새 비밀번호 확인"
          autoComplete="new-password"
          value={passwordConfirm}
          onChange={(event) => {
            setPasswordConfirm(event.target.value);
            setErrors((prev) => ({ ...prev, passwordConfirm: undefined }));
          }}
          error={errors.passwordConfirm}
        />
        <Button
          type="submit"
          size="lg"
          className="w-full"
          isLoading={resetPassword.isPending}
          disabled={code.length !== CODE_LENGTH || isCodeExpired}
        >
          비밀번호 바꾸기
        </Button>
      </form>

      <div className="flex flex-col items-center gap-1.5 text-[13px] leading-normal">
        <p className="flex items-center gap-1.5">
          <span className="text-fg-sub">메일을 받지 못했나요?</span>
          <button
            type="button"
            onClick={() => requestCode(sentTo)}
            disabled={resendWaitSec > 0 || sendCode.isPending}
            className="cursor-pointer font-medium text-primary disabled:cursor-not-allowed disabled:text-fg-disabled"
          >
            코드 다시 받기
            {resendWaitSec > 0 && ` (${formatTime(resendWaitSec)})`}
          </button>
        </p>
        <button
          type="button"
          onClick={() => {
            setSentTo(null);
            setErrors({});
          }}
          className="cursor-pointer text-xs text-fg-sub underline-offset-2 hover:underline"
        >
          다른 이메일로 받기
        </button>
        <p className="text-xs text-fg-sub">
          메일이 오지 않으면 스팸함을 확인해 주세요.
        </p>
      </div>
    </AuthCard>
  );
};

export default PasswordResetPage;
