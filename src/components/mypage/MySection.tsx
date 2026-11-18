import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface MySectionProps {
  title: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}

// 20a ~ 20c 마이페이지 한 묶음 (제목 + 회색 상자)
export const MySection = ({ title, aside, children }: MySectionProps) => (
  <section className="flex flex-col gap-3">
    <div className="flex items-center justify-between leading-normal">
      <h2 className="flex items-baseline gap-1.5 text-base font-semibold">
        {title}
      </h2>
      {aside}
    </div>
    {children}
  </section>
);

// 회색 상자 안 줄 목록 (줄 사이 경계선)
export const InfoList = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-col overflow-hidden rounded-lg bg-subtle">
    {children}
  </div>
);

interface InfoRowProps {
  label: string;
  children: ReactNode;
  action?: ReactNode;
  className?: string;
}

export const InfoRow = ({
  label,
  children,
  action,
  className,
}: InfoRowProps) => (
  <div
    className={cn(
      'flex min-h-[52px] items-center gap-4 border-frame-line px-5 py-3.5 text-sm leading-normal [&:not(:first-child)]:border-t',
      className,
    )}
  >
    <p className="w-30 shrink-0 font-medium text-fg-sub">{label}</p>
    <div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>
    {action}
  </div>
);

// 흰 바탕 · 테두리 작은 라벨 (직무 · 기술)
export const OutlineChip = ({
  children,
  muted = false,
}: {
  children: ReactNode;
  muted?: boolean;
}) => (
  <span
    className={cn(
      'shrink-0 rounded border border-frame-line bg-surface px-2 py-0.5 text-xs leading-normal font-medium',
      muted ? 'text-fg-sub' : 'text-fg',
    )}
  >
    {children}
  </span>
);

// 회색 상자 오른쪽 흰 버튼 (변경 · 수정 · 로그아웃)
export const RowButton = ({
  children,
  onClick,
  tone = 'default',
  disabled = false,
}: {
  children: ReactNode;
  onClick: () => void;
  tone?: 'default' | 'danger';
  disabled?: boolean;
}) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className={cn(
      'shrink-0 cursor-pointer rounded-lg border bg-surface px-3.5 py-2 text-[13px] leading-normal font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50',
      tone === 'danger'
        ? 'border-danger text-danger'
        : 'border-frame-line text-fg hover:bg-subtle',
    )}
  >
    {children}
  </button>
);
