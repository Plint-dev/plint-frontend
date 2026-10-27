import { cn } from '@/lib/cn';

type StatusDotColor = 'gray' | 'blue' | 'green' | 'yellow' | 'orange' | 'red';

interface StatusDotProps {
  color: StatusDotColor;
  label: string;
  className?: string;
}

// 상태 → 색 매핑은 도메인 쪽(features)에서 정하고 여기선 색만 받음
const COLOR_CLASS: Record<StatusDotColor, { dot: string; text: string }> = {
  gray: { dot: 'bg-dot-gray', text: 'text-fg-sub' },
  blue: { dot: 'bg-primary', text: 'text-primary' },
  green: { dot: 'bg-success', text: 'text-success' },
  yellow: { dot: 'bg-warning', text: 'text-warning' },
  orange: { dot: 'bg-conflict', text: 'text-conflict' },
  red: { dot: 'bg-danger', text: 'text-danger' },
};

const StatusDot = ({ color, label, className }: StatusDotProps) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 text-xs leading-normal font-medium whitespace-nowrap',
        COLOR_CLASS[color].text,
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn('size-1.5 rounded-full', COLOR_CLASS[color].dot)}
      />
      {label}
    </span>
  );
};

export default StatusDot;
