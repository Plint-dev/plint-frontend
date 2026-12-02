import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';

import AuthCard from '@/components/auth/AuthCard';
import AuthDivider from '@/components/auth/AuthDivider';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import PasswordInput from '@/components/ui/PasswordInput';
import useToast from '@/components/ui/useToast';
import { useInvite, useSendEmailCode, useSignup } from '@/features/auth/hooks';
import { inviteTokenStorage } from '@/features/auth/session';
import { useSignupStore } from '@/features/auth/signupStore';
import useGoogleLogin from '@/features/auth/useGoogleLogin';
import { createVerifyState } from '@/features/auth/verifyState';
import {
  PASSWORD_PATTERN,
  PASSWORD_RULE_MESSAGE,
} from '@/features/auth/passwordRule';
import { getErrorMessage, isApiError } from '@/lib/apiError';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface SignupErrors {
  name?: string;
  email?: string;
  password?: string;
  passwordConfirm?: string;
}

const validate = (
  name: string,
  email: string,
  password: string,
  passwordConfirm: string,
) => {
  const errors: SignupErrors = {};
  if (!name.trim()) errors.name = '이름을 입력해 주세요.';
  if (!EMAIL_PATTERN.test(email.trim()))
    errors.email = '이메일 형식을 다시 확인해 주세요.';
  if (!PASSWORD_PATTERN.test(password)) errors.password = PASSWORD_RULE_MESSAGE;
  if (!passwordConfirm)
    errors.passwordConfirm = '비밀번호를 한 번 더 입력해 주세요.';
  else if (passwordConfirm !== password)
    errors.passwordConfirm = '비밀번호가 일치하지 않습니다.';
  return errors;
};

// 01b 직접 가입 · 01c 초대 링크로 가입 (?invite=초대 코드)
const SignupPage = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const inviteCode = searchParams.get('invite');
  const { data: invite } = useInvite(inviteCode ?? '');
  const { showToast } = useToast();
  const signup = useSignup();
  const sendEmailCode = useSendEmailCode();
  const googleLogin = useGoogleLogin();

  const [name, setName] = useState('');
  // 고치기 전까지는 초대받은 이메일을 미리 채워 둠
  const [emailInput, setEmail] = useState<string | null>(null);
  const email = emailInput ?? invite?.email ?? '';
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [errors, setErrors] = useState<SignupErrors>({});

  // 고쳐 입력하면 그 칸 오류만 지움. 다시 검사는 제출할 때
  const clearError = (field: keyof SignupErrors) =>
    setErrors((prev) => ({ ...prev, [field]: undefined }));

  // 가입(AUTH-03) → 인증 코드 보내기(AUTH-01) → 메일 인증 화면
  // 인증 전 이메일로 다시 가입하면 성공(이름 · 비밀번호 덮어씀), 인증까지 마친 이메일만 409
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate(name, email, password, passwordConfirm);
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    const trimmedEmail = email.trim();
    if (inviteCode) inviteTokenStorage.set(inviteCode);
    signup.mutate(
      { name: name.trim(), email: trimmedEmail, password },
      {
        onSuccess: async () => {
          useSignupStore.getState().setCredentials(trimmedEmail, password);
          const verifyState = await createVerifyState(
            trimmedEmail,
            inviteCode,
            sendEmailCode.mutateAsync,
          );
          navigate('/signup/verify', { state: verifyState });
        },
        onError: (signupError) => {
          if (isApiError(signupError, 'AUTH_409_EMAIL_ALREADY_USED')) {
            setErrors({ email: getErrorMessage(signupError) });
          } else if (isApiError(signupError, 'AUTH_400_PASSWORD_TOO_LONG')) {
            setErrors({ password: getErrorMessage(signupError) });
          } else {
            showToast({ type: 'error', message: getErrorMessage(signupError) });
          }
        },
      },
    );
  };

  const handleGoogleSignup = () => {
    if (inviteCode) inviteTokenStorage.set(inviteCode);
    googleLogin.start();
  };

  const submitLabel = invite ? '가입하고 합류하기' : '가입하기';

  return (
    <AuthCard
      title={invite ? '가입하고 팀에 합류하기' : '회원가입'}
      header={
        invite && (
          <div className="flex items-center gap-3 rounded-xl bg-subtle p-3.5">
            <span
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-[10px] bg-team-logo text-sm leading-normal font-semibold"
            >
              {invite.teamName.slice(0, 1)}
            </span>
            <div className="min-w-0 leading-normal">
              <p className="truncate text-[15px] font-semibold">
                {invite.teamName}
              </p>
              <p className="truncate text-[13px] text-fg-sub">
                {invite.invitedBy} 님의 초대
              </p>
            </div>
          </div>
        )
      }
    >
      <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
        <Input
          variant="filled"
          label="이름"
          required
          placeholder="이름 입력"
          autoComplete="name"
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            clearError('name');
          }}
          error={errors.name}
        />
        <Input
          variant="filled"
          type="email"
          label="이메일"
          required
          placeholder="name@company.com"
          autoComplete="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            clearError('email');
          }}
          error={errors.email}
        />
        <PasswordInput
          variant="filled"
          label="비밀번호"
          required
          placeholder="8자 이상"
          autoComplete="new-password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            clearError('password');
          }}
          hint="영문과 숫자를 함께 사용해야 합니다."
          error={errors.password}
        />
        <PasswordInput
          variant="filled"
          label="비밀번호 확인"
          required
          placeholder="비밀번호 다시 입력"
          autoComplete="new-password"
          value={passwordConfirm}
          onChange={(event) => {
            setPasswordConfirm(event.target.value);
            clearError('passwordConfirm');
          }}
          error={errors.passwordConfirm}
        />
        <Button
          type="submit"
          size="lg"
          className="w-full"
          isLoading={signup.isPending || sendEmailCode.isPending}
        >
          {submitLabel}
        </Button>
      </form>

      <p className="flex justify-center gap-1.5 text-[13px] leading-normal">
        <span className="text-fg-sub">이미 계정이 있으신가요?</span>
        <Link to="/login" className="font-medium text-primary">
          로그인
        </Link>
      </p>

      <AuthDivider />

      <Button
        variant="secondary"
        size="lg"
        className="w-full"
        isLoading={googleLogin.isPending}
        onClick={handleGoogleSignup}
      >
        Google로 {submitLabel}
      </Button>
    </AuthCard>
  );
};

export default SignupPage;
