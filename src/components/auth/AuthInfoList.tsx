import type { ReactNode } from 'react';

import { MOCK_AUTH } from '@/mocks/auth';

interface AuthInfoItem {
  label: string;
  value: ReactNode;
}

interface AuthInfoListProps {
  items: AuthInfoItem[];
}

// 초대 · 대기 화면의 '항목 - 값' 목록
export const AuthInfoList = ({ items }: AuthInfoListProps) => {
  return (
    <dl className="flex flex-col gap-2 text-[13px] leading-normal">
      {items.map(({ label, value }) => (
        <div key={label} className="flex items-start gap-3">
          <dt className="w-22 shrink-0 text-fg-sub">{label}</dt>
          <dd className="flex min-w-0 flex-1 items-start gap-3">{value}</dd>
        </div>
      ))}
    </dl>
  );
};

// '내 계정' 값: 이메일 + 계정 바꾸기
// TODO: 계정 바꾸기 = 로그아웃 후 로그인 화면으로 (로그인 API 연결 후)
export const AccountValue = () => {
  return (
    <>
      <span className="min-w-0 flex-1 truncate">{MOCK_AUTH.email}</span>
      <button
        type="button"
        className="shrink-0 cursor-pointer font-medium text-primary"
      >
        계정 바꾸기
      </button>
    </>
  );
};
