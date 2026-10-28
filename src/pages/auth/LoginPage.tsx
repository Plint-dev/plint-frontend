import { useState } from 'react';
import type { FormEvent } from 'react';
import { Link } from 'react-router';

import AuthCard from '@/components/auth/AuthCard';
import AuthDivider from '@/components/auth/AuthDivider';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';

const LOGIN_ERROR = '이메일 또는 비밀번호를 다시 확인해 주세요.';

// 01a 로그인
const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [hasError, setHasError] = useState(false);

  // TODO: 로그인 API 연결. 지금은 빈 칸만 오류로 처리
  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setHasError(!email.trim() || !password);
  };

  // TODO: Google 로그인 연결
  const handleGoogleLogin = () => {};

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
            setHasError(false);
          }}
          aria-invalid={hasError || undefined}
          // 오류 문구는 비밀번호 칸 아래 하나만 두고 이메일 칸도 같이 가리킴
          aria-describedby={hasError ? 'login-password-error' : undefined}
        />
        <Input
          id="login-password"
          type="password"
          label="비밀번호"
          required
          autoComplete="current-password"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            setHasError(false);
          }}
          error={hasError ? LOGIN_ERROR : undefined}
        />
        <Button type="submit" size="lg" className="w-full">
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
        onClick={handleGoogleLogin}
      >
        Google로 계속하기
      </Button>
    </AuthCard>
  );
};

export default LoginPage;
