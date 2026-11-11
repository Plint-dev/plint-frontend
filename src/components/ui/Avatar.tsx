import { cn } from '@/lib/cn';

type AvatarSize = 'md' | 'xl';
type AvatarShape = 'circle' | 'rounded';

interface AvatarProps {
  name: string;
  // md: 사람 (기본) · xl: 팀 로고 자리
  size?: AvatarSize;
  shape?: AvatarShape;
  className?: string;
}

const SIZE_CLASS: Record<AvatarSize, string> = {
  md: 'size-7 text-xs font-medium',
  xl: 'size-14 text-lg font-semibold',
};

const SHAPE_CLASS: Record<AvatarShape, string> = {
  circle: 'rounded-full',
  rounded: 'rounded-xl',
};

// 이름은 옆에 글자로 함께 보이므로 아바타 자체는 읽지 않음
const Avatar = ({
  name,
  size = 'md',
  shape = 'circle',
  className,
}: AvatarProps) => {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'inline-flex shrink-0 items-center justify-center bg-avatar leading-normal text-fg',
        SIZE_CLASS[size],
        SHAPE_CLASS[shape],
        className,
      )}
    >
      {name.slice(0, 1)}
    </span>
  );
};

export default Avatar;
