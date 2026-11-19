import { cn } from '@/lib/cn';

interface PlusIconProps {
  size?: number;
  className?: string;
}

// 새로 만들기 버튼의 + (글자색을 따라감)
const PlusIcon = ({ size = 14, className }: PlusIconProps) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 16 16"
    fill="none"
    aria-hidden="true"
    className={cn('shrink-0', className)}
  >
    <path
      d="M8 3v10M3 8h10"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
    />
  </svg>
);

export default PlusIcon;
