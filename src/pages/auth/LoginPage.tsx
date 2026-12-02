import { useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';

import AuthCard from '@/components/auth/AuthCard';
import AuthDivider from '@/components/auth/AuthDivider';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import PasswordInput from '@/components/ui/PasswordInput';
import useToast from '@/components/ui/useToast';
import { useLogin, useSendEmailCode } from '@/features/auth/hooks';
import { getPathAfterLogin } from '@/features/auth/session';
import { useSignupStore } from '@/features/auth/signupStore';
import useGoogleLogin from '@/features/auth/useGoogleLogin';
import { createVerifyState } from '@/features/auth/verifyState';
import { getErrorMessage, isApiError } from '@/lib/apiError';

import type { PasswordResetLocationState } from '@/pages/auth/PasswordResetPage';

const LOGIN_ERROR = '이메일 또는 비밀번호를 다시 확인해 주세요.';

const LOGIN_ERROR_MESSAGES = {
  AUTH_401_LOGIN_FAILED: LOGIN_ERROR,
  AUTH_429_LOGIN_LOCKED:
    '로그인을 여러 번 실패했습니다. 10분 뒤 다시 시도해 주세요.',
};

// Google 로그인이 실패하면 서버가 /login?error=코드로 보냄
const GOOGLE_ERROR_MESSAGES: Record<string, string> = {
  AUTH_401_OAUTH_FAILED: 'Google 로그인에 실패했습니다. 다시 시도해 주세요.',
  AUTH_400_INVALID_STATE: '로그인 요청이 만료되었습니다. 다시 시도해 주세요.',
  AUTH_403_EMAIL_NOT_VERIFIED: '메일 인증을 마친 뒤 로그인할 수 있습니다.',
};
const GOOGLE_ERROR_FALLBACK = '로그인하지 못했습니다. 다시 시도해 주세요.';

// 01a 로그인
const LoginPage = () => {
  const navigate = useNavigate();
  // 비밀번호 재설정을 마치고 오면 그 이메일을 채워 둠
  const { state } = useLocation() as {
    state: PasswordResetLocationState | null;
  };
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();
  const login = useLogin();
  const sendEmailCode = useSendEmailCode();
  const googleLogin = useGoogleLogin();

  const [email, setEmail] = useState(state?.email ?? '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();

  // Google 로그인 실패 코드는 한 번만 알리고 주소에서 지움
  const googleError = searchParams.get('error');
  const shownGoogleError = useRef(false);
  useEffect(() => {
    if (!googleError || shownGoogleError.current) return;
    shownGoogleError.current = true;
    showToast({
      type: 'error',
      message: GOOGLE_ERROR_MESSAGES[googleError] ?? GOOGLE_ERROR_FALLBACK,
    });
    setSearchParams({}, { replace: true });
  }, [googleError, setSearchParams, showToast]);

  // 메일 인증을 안 한 계정: 코드를 다시 보내고 메일 인증 화면으로
  const goVerifyEmail = async (trimmedEmail: string) => {
    useSignupStore.getState().setCredentials(trimmedEmail, password);
    const verifyState = await createVerifyState(
      trimmedEmail,
      null,
      sendEmailCode.mutateAsync,
    );
    navigate('/signup/verify', { state: verifyState });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError(LOGIN_ERROR);
      return;
    }
    login.mutate(
      { email: trimmedEmail, password },
      {
        onSuccess: ({ next }) =>
          navigate(getPathAfterLogin(next), { replace: true }),
        onError: (loginError) => {
          if (isApiError(loginError, 'AUTH_403_EMAIL_NOT_VERIFIED')) {
            void goVerifyEmail(trimmedEmail);
            return;
          }
          setError(getErrorMessage(loginError, LOGIN_ERROR_MESSAGES));
        },
      },
    );
  };

  return (
    <AuthCard title="로그인">
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          type="email"
          label="이메일"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setError(undefined);
          }}
          aria-invalid={Boolean(error) || undefined}
          // 오류 문구는 비밀번호 칸 아래 하나만 두고 이메일 칸도 같이 가리킴
          aria-describedby={error ? 'login-password-error' : undefined}
        />
        <PasswordInput
          id="login-password"
          label="비밀번호"
          required
          autoComplete="current-password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setError(undefined);
          }}
          error={error}
        />
        <Link
          to="/password/reset"
          state={{ email: email.trim() } satisfies PasswordResetLocationState}
          className="-mt-2 self-end text-[11px] leading-normal text-fg-sub hover:text-fg"
        >
          비밀번호를 잊으셨나요?
        </Link>
        <Button
          type="submit"
          size="lg"
          className="w-full"
          isLoading={login.isPending || sendEmailCode.isPending}
        >
          로그인
        </Button>
      </form>

      <p className="flex justify-center gap-1.5 text-[13px] leading-normal">
        <span className="text-fg-sub">계정이 없으신가요?</span>
        <Link to="/signup" className="font-medium text-primary">
          회원가입
        </Link>
      </p>

      <AuthDivider />

      <Button
        variant="secondary"
        size="lg"
        className="w-full"
        isLoading={googleLogin.isPending}
        onClick={googleLogin.start}
      >
        Google로 계속하기
      </Button>
    </AuthCard>
  );
};

export default LoginPage;
