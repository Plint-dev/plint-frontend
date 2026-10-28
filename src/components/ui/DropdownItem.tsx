import type { ComponentProps } from 'react';

import { cn } from '@/lib/cn';

interface DropdownItemProps extends ComponentProps<'button'> {
  isSelected?: boolean;
  tone?: 'default' | 'danger';
}

const DropdownItem = ({
  isSelected = false,
  tone = 'default',
  className,
  children,
  ...props
}: DropdownItemProps) => {
  return (
    <button
      type="button"
      aria-current={isSelected || undefined}
      className={cn(
        'flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-[13px] leading-normal whitespace-nowrap hover:bg-subtle focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:text-fg-disabled disabled:hover:bg-transparent',
        tone === 'danger' ? 'text-danger' : 'text-fg',
        isSelected && 'font-medium',
        className,
      )}
      {...props}
    >
      {children}
      {isSelected && (
        <span aria-hidden="true" className="ml-auto pl-4">
          ✓
        </span>
      )}
    </button>
  );
};

export default DropdownItem;
