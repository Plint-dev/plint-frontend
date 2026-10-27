import { cn } from '@/lib/cn';

interface ArrowDownIconProps {
  size?: number;
  className?: string;
}

const ArrowDownIcon = ({ size = 16, className }: ArrowDownIconProps) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      fill="none"
      aria-hidden="true"
      className={cn('shrink-0', className)}
    >
      <path d="M4 6H12L8 11L4 6Z" fill="currentColor" />
    </svg>
  );
};

export default ArrowDownIcon;
