import { useId } from 'react';
import type { ComponentProps } from 'react';

import FormField from '@/components/ui/FormField';
import { cn } from '@/lib/cn';

type InputVariant = 'default' | 'filled' | 'dialog' | 'search';

interface InputProps extends ComponentProps<'input'> {
  variant?: InputVariant;
  label?: string;
  error?: string;
}

const BOX_CLASS: Record<InputVariant, string> = {
  default: 'h-11 rounded-lg bg-surface px-3 text-sm',
  filled: 'h-11 rounded-lg bg-fill px-3 text-sm',
  dialog: 'h-10 rounded-[10px] bg-surface px-3 text-sm',
  search: 'h-9 rounded-lg bg-subtle px-3 text-[13px]',
};

const BORDER_CLASS: Record<InputVariant, string> = {
  default: 'border-border-strong',
  filled: 'border-transparent',
  dialog: 'border-input-border',
  search: 'border-transparent',
};

const Input = ({
  variant = 'default',
  label,
  error,
  id,
  className,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  ...props
}: InputProps) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <FormField id={inputId} label={label} error={error}>
      <input
        id={inputId}
        aria-invalid={error ? true : ariaInvalid}
        aria-describedby={
          [ariaDescribedBy, error && `${inputId}-error`]
            .filter(Boolean)
            .join(' ') || undefined
        }
        className={cn(
          'w-full border leading-normal text-fg outline-none placeholder:text-fg-muted disabled:cursor-not-allowed disabled:text-fg-disabled',
          BOX_CLASS[variant],
          // 포커스 1.5px = 테두리 1px + 링 0.5px (크기 변화 없음)
          error
            ? 'border-danger focus:ring-[0.5px] focus:ring-danger'
            : cn(
                BORDER_CLASS[variant],
                'focus:border-primary focus:ring-[0.5px] focus:ring-primary',
              ),
          className,
        )}
        {...props}
      />
    </FormField>
  );
};

export default Input;
