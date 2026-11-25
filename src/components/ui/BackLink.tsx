import { Link } from 'react-router';
import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface BackLinkProps {
  // 돌아갈 곳. 떠나기 전에 확인이 필요하면 to 대신 onClick
  to?: string;
  onClick?: () => void;
  // 화면 맨 위가 아닌 곳(상단 바 등)에 둘 때 false: 위아래 여백 없이 모양만
  hasPageGap?: boolean;
  children: ReactNode;
}

// 화면 맨 위 뒤로가기 (모든 화면 공통). 누르는 버튼으로 보이게 둥근 테두리 + ‹,
// 제목과 붙어 보이지 않게 위로 올리고 아래를 더 띄움
const PAGE_GAP_CLASS = '-mt-6 mb-6';
const CLASS_NAME =
  'inline-flex cursor-pointer items-center gap-1 self-start rounded-full border border-border-strong bg-surface py-1 pr-3 pl-2 text-[13px] leading-normal font-medium text-fg hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

const ChevronLeftIcon = () => (
  <svg
    aria-hidden="true"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="shrink-0"
  >
    <path d="M15 18l-6-6 6-6" />
  </svg>
);

const BackLink = ({
  to,
  onClick,
  hasPageGap = true,
  children,
}: BackLinkProps) => {
  const className = cn(hasPageGap && PAGE_GAP_CLASS, CLASS_NAME);
  return to ? (
    <Link to={to} className={className}>
      <ChevronLeftIcon />
      <span>{children}</span>
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={className}>
      <ChevronLeftIcon />
      <span>{children}</span>
    </button>
  );
};

export default BackLink;
