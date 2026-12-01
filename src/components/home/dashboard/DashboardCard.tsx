import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface DashboardCardProps {
  title: string;
  // 제목 오른쪽 (범례 · 전체 보기 등)
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}

// 02f 홈 4분할의 한 칸
export const DashboardCard = ({
  title,
  aside,
  children,
  className,
}: DashboardCardProps) => (
  <section
    className={cn(
      'flex min-w-0 flex-1 flex-col gap-4 rounded-lg bg-subtle px-6 py-5',
      className,
    )}
  >
    <div className="flex items-center justify-between gap-3 leading-normal">
      <h2 className="truncate text-base font-semibold">{title}</h2>
      {aside}
    </div>
    {children}
  </section>
);

interface SummaryProps {
  value: number;
  text: string;
}

// 큰 숫자 + 설명 (26 건 · 지난주보다 4건 많아요)
export const DashboardSummary = ({ value, text }: SummaryProps) => (
  <p className="flex items-baseline gap-1.5 leading-normal">
    <span className="text-[28px] font-bold">{value}</span>
    <span className="text-[13px] text-fg-sub">{text}</span>
  </p>
);

interface EmptyProps {
  icon: string;
  title: string;
  description: string;
}

// 02h 빈 상태 (요청 건 없음 · 공지 없음)
export const DashboardEmpty = ({ icon, title, description }: EmptyProps) => (
  <div className="flex flex-col items-center justify-center gap-2 rounded-lg bg-surface px-4 py-10 text-center leading-normal">
    <span className="mb-1 flex size-11 items-center justify-center rounded-full bg-secondary">
      <img src={icon} className="dark:invert" alt="" width={20} height={20} />
    </span>
    <p className="text-[15px] font-semibold">{title}</p>
    <p className="text-[13px] text-fg-sub">{description}</p>
  </div>
);

// 의견 요청 · 점검 같은 작은 분류 칩
export const KindChip = ({
  label,
  className,
}: {
  label: string;
  className: string;
}) => (
  <span
    className={cn(
      'shrink-0 rounded px-1.5 py-px text-[11px] leading-normal font-semibold',
      className,
    )}
  >
    {label}
  </span>
);
