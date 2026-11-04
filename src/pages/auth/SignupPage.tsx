import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';

import AuthCard from '@/components/auth/AuthCard';
import AuthDivider from '@/components/auth/AuthDivider';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { MOCK_INVITE, mockSendEmailCode } from '@/mocks/auth';

import type { EmailVerifyState } from '@/pages/auth/EmailVerifyPage';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_PATTERN = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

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
  if (!PASSWORD_PATTERN.test(password))
    errors.password = '8자 이상, 영문과 숫자를 함께 사용해 주세요.';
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
  // TODO: 초대 코드로 초대 정보 조회
  const invite = inviteCode ? MOCK_INVITE : null;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [errors, setErrors] = useState<SignupErrors>({});

  // 고쳐 입력하면 그 칸 오류만 지움. 다시 검사는 제출할 때
  const clearError = (field: keyof SignupErrors) =>
    setErrors((prev) => ({ ...prev, [field]: undefined }));

  // TODO: #34 AUTH-03 가입 → AUTH-01 코드 보내기 API 연결. 성공(next: VERIFY_EMAIL)하면 메일 인증으로
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextErrors = validate(name, email, password, passwordConfirm);
    setErrors(nextErrors);
    if (Object.values(nextErrors).some(Boolean)) return;

    const verifyState: EmailVerifyState = {
      email: email.trim(),
      inviteCode,
      ...mockSendEmailCode(),
    };
    navigate('/signup/verify', { state: verifyState });
  };

  // TODO: Google 가입 연결
  const handleGoogleSignup = () => {};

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
                {invite.inviterName} 님의 초대 · {invite.projectName}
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
        <Input
          variant="filled"
          type="password"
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
        <Input
          variant="filled"
          type="password"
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
        <Button type="submit" size="lg" className="w-full">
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
        onClick={handleGoogleSignup}
      >
        Google로 {submitLabel}
      </Button>
    </AuthCard>
  );
};

export default SignupPage;
