import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router';

import AuthCard from '@/components/auth/AuthCard';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import useToast from '@/components/ui/useToast';
import { MOCK_EMAIL_VERIFY, mockSendEmailCode } from '@/mocks/auth';
import { NEXT_STEP } from '@/types/code';

import type { NextStep } from '@/types/code';

const CODE_LENGTH = 6;

const CODE_INVALID_MESSAGE = '인증 코드가 맞지 않습니다.';
const CODE_EXPIRED_MESSAGE =
  '인증 코드가 만료되었습니다. 코드를 다시 받아 주세요.';
const MAIL_SEND_FAILED_MESSAGE =
  '인증 메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.';

// TODO: #34 PENDING_APPROVAL(초대 수락 뒤 승인 대기) 이동 경로 정하기
const NEXT_PATH: Partial<Record<NextStep, string>> = {
  [NEXT_STEP.HOME]: '/',
  [NEXT_STEP.ONBOARDING]: '/onboarding',
  [NEXT_STEP.WAITING_INVITE]: '/invite-waiting',
};

// 가입 화면(01b · 01c)에서 넘겨주는 값. 새로고침해도 남은 시간이 맞도록 보낸 시각 기준 값을 함께 둠
export interface EmailVerifyState {
  email: string;
  inviteCode: string | null;
  // 코드 만료 시각. 메일 발송이 실패하면 null
  expiresAt: number | null;
  // 코드 다시 받기가 가능해지는 시각
  resendAt: number;
}

const formatTime = (totalSec: number) => {
  const sec = Math.max(totalSec, 0);
  return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
};

// 01b · 01c 가입 → 메일 인증 코드 입력 (Figma 시안 없음)
const EmailVerifyPage = () => {
  const { state } = useLocation() as { state: EmailVerifyState | null };
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [now, setNow] = useState(() => Date.now());
  const [code, setCode] = useState('');
  // 틀린 횟수 제한은 서버가 지킴 (5번 틀리면 코드 무효). 화면은 안내만
  const [failCount, setFailCount] = useState(0);
  const [error, setError] = useState<string>();

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!state?.email) return <Navigate to="/signup" replace />;

  const { expiresAt, resendAt } = state;

  const remainingSec =
    expiresAt === null ? 0 : Math.ceil((expiresAt - now) / 1000);
  const resendWaitSec = Math.ceil((resendAt - now) / 1000);
  // 시간이 지났거나 5번 틀리면 코드가 지워짐 → 다시 받아야 함
  const isCodeExpired =
    expiresAt !== null &&
    (remainingSec <= 0 || failCount >= MOCK_EMAIL_VERIFY.maxAttempts);
  // 발송 실패는 다시 받기에 성공할 때까지 계속 보여 줌 (입력해도 사라지지 않음)
  const visibleError =
    expiresAt === null
      ? MAIL_SEND_FAILED_MESSAGE
      : isCodeExpired
        ? CODE_EXPIRED_MESSAGE
        : error;

  // TODO: #34 AUTH-02 코드 확인 API 연결
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (code !== MOCK_EMAIL_VERIFY.validCode) {
      setFailCount((count) => count + 1);
      setError(CODE_INVALID_MESSAGE);
      return;
    }
    // 초대 링크로 가입했으면 초대 수락 화면으로 돌아가 수락
    if (state.inviteCode) {
      navigate(`/invite/${state.inviteCode}`, { replace: true });
      return;
    }
    navigate(NEXT_PATH[MOCK_EMAIL_VERIFY.next] ?? '/', { replace: true });
  };

  // TODO: #34 AUTH-01 코드 보내기 API 연결 (1분 안에 다시 보내면 AUTH_429_TOO_MANY_REQUESTS)
  const handleResend = () => {
    const sent = mockSendEmailCode();
    if (sent.expiresAt === null) {
      setError(MAIL_SEND_FAILED_MESSAGE);
      return;
    }
    const nextState: EmailVerifyState = { ...state, ...sent };
    navigate('/signup/verify', { replace: true, state: nextState });
    setNow(Date.now());
    setCode('');
    setFailCount(0);
    setError(undefined);
    showToast({ message: '인증 코드를 다시 보냈어요.' });
  };

  return (
    <AuthCard title="메일 인증">
      <p className="text-sm leading-normal text-fg-sub">
        <span className="font-medium break-all text-fg">{state.email}</span>{' '}
        주소로 {CODE_LENGTH}자리 인증 코드를 보냈어요.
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
        <Button
          type="submit"
          size="lg"
          className="w-full"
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
            disabled={resendWaitSec > 0}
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
