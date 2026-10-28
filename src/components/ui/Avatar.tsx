import { cn } from '@/lib/cn';

interface AvatarProps {
  name: string;
  className?: string;
}

// 이름은 옆에 글자로 함께 보이므로 아바타 자체는 읽지 않음
const Avatar = ({ name, className }: AvatarProps) => {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-avatar text-xs leading-normal font-medium text-fg',
        className,
      )}
    >
      {name.slice(0, 1)}
    </span>
  );
};

export default Avatar;
