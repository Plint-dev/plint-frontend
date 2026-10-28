import type { ReactNode } from 'react';

interface AuthCardProps {
  title: string;
  // 제목 위에 들어가는 내용 (예: 초대한 팀)
  header?: ReactNode;
  children: ReactNode;
}

// 01 로그인 · 가입 · 초대 화면 공통 카드. 레이아웃 없이 가운데에 띄움
const AuthCard = ({ title, header, children }: AuthCardProps) => {
  return (
    <main className="flex min-h-screen items-center justify-center bg-subtle px-4 py-10">
      <div className="flex w-full max-w-[420px] flex-col gap-4 rounded-2xl bg-surface p-8">
        <p className="text-[15px] leading-normal font-semibold text-fg-sub">
          Plint
        </p>
        {header}
        <h1 className="text-[22px] leading-normal font-semibold tracking-[-0.02em]">
          {title}
        </h1>
        {children}
      </div>
    </main>
  );
};

export default AuthCard;
