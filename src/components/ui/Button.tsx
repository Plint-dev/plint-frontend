import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'text'
  | 'danger'
  | 'warning'
  | 'outline'
  | 'outline-primary'
  | 'dark';

type ButtonSize = 'lg' | 'md' | 'sm' | 'xs';

interface ButtonProps extends ComponentProps<'button'> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  // 요청 중: 색은 유지하고 클릭만 막음 (비활성처럼 회색으로 바뀌지 않음)
  isLoading?: boolean;
}

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: 'bg-primary-fill text-on-primary-fill',
  secondary: 'bg-secondary text-fg',
  text: 'text-primary',
  danger: 'bg-danger-button text-white',
  warning: 'border border-warning-line bg-surface text-warning',
  outline: 'border border-outline bg-surface text-fg',
  'outline-primary': 'border border-outline bg-surface text-primary',
  dark: 'bg-dark text-white',
};

const SIZE_CLASS: Record<ButtonSize, string> = {
  lg: 'h-11 rounded-lg px-4 text-sm',
  md: 'h-[41px] rounded-lg px-4 text-sm',
  sm: 'h-8 rounded-lg px-3 text-[13px]',
  xs: 'h-7 rounded-md px-2.5 text-xs',
};

const Button = ({
  variant = 'primary',
  size = 'md',
  type = 'button',
  isLoading = false,
  className,
  children,
  onClick,
  ...props
}: ButtonProps) => {
  return (
    <button
      type={type}
      aria-busy={isLoading || undefined}
      aria-disabled={isLoading || undefined}
      onClick={isLoading ? (event) => event.preventDefault() : onClick}
      className={cn(
        'inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 leading-normal font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed',
        VARIANT_CLASS[variant],
        SIZE_CLASS[size],
        variant === 'text'
          ? 'disabled:text-disabled-fg'
          : 'disabled:border-transparent disabled:bg-disabled-bg disabled:text-disabled-fg',
        isLoading && 'cursor-wait',
        className,
      )}
      {...props}
    >
      {isLoading && (
        <span
          aria-hidden="true"
          className="size-3.5 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </button>
  );
};

export default Button;
