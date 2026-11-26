import { cn } from '@/lib/cn';

interface NumberBadgeProps {
  no: number;
  // primary: 원문 · 이슈 목록 번호 · warning: 추출 확인 · success: 확인함 · muted: 뺀 구간
  tone?: 'primary' | 'warning' | 'success' | 'muted';
  className?: string;
}

const TONE_CLASS = {
  primary: 'border-primary text-primary',
  warning: 'border-warning text-warning',
  success: 'border-success text-success',
  muted: 'border-fg-muted text-fg-muted',
} as const;

// 동그라미 안 번호. 유니코드 ①~⑳은 20까지만 있어 21부터 깨지므로 직접 그림 (TC-11)
// 두 자리 · 세 자리는 옆으로 늘어난 알약 모양
const NumberBadge = ({ no, tone = 'primary', className }: NumberBadgeProps) => (
  <span
    className={cn(
      'inline-flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full border-[1.5px] px-[3px] relative -top-px align-middle text-[11px] leading-none font-semibold tabular-nums',
      TONE_CLASS[tone],
      className,
    )}
  >
    {no}
  </span>
);

export default NumberBadge;
