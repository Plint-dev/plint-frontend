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

export interface DashboardStat {
  label: string;
  value: number;
  // 숫자 오른쪽에 붙는 칩 (지난주 비교 등)
  extra?: ReactNode;
}

// 이름 위 · 큰 숫자 아래, 칸 사이는 세로 구분선 (새 이슈 27건)
export const DashboardStats = ({ items }: { items: DashboardStat[] }) => (
  <dl className="flex items-stretch divide-x divide-line leading-normal">
    {items.map((item) => (
      <div
        key={item.label}
        className="flex min-w-0 flex-1 flex-col gap-1 px-6 first:pl-0 last:pr-0"
      >
        <dt className="text-[13px] text-fg-sub">{item.label}</dt>
        <dd className="flex items-baseline gap-0.5">
          <span className="text-[26px] leading-none font-bold tabular-nums">
            {item.value}
          </span>
          <span className="text-sm font-medium text-fg-sub">건</span>
          {item.extra}
        </dd>
      </div>
    ))}
  </dl>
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
