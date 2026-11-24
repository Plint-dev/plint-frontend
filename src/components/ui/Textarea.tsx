import { useId } from 'react';
import type { ComponentProps } from 'react';

import FormField from '@/components/ui/FormField';
import { cn } from '@/lib/cn';

interface TextareaProps extends ComponentProps<'textarea'> {
  // filled: 화면 안 회색 칸 · dialog: 창 안 흰 칸 (테두리)
  variant?: 'filled' | 'dialog';
  label?: string;
  error?: string;
  // 꼭 채울 칸이면 이름 뒤 빨간 *
  isRequired?: boolean;
}

const Textarea = ({
  variant = 'filled',
  label,
  error,
  isRequired,
  id,
  className,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  ...props
}: TextareaProps) => {
  const generatedId = useId();
  const textareaId = id ?? generatedId;

  return (
    <FormField
      id={textareaId}
      label={label}
      error={error}
      isRequired={isRequired}
    >
      <textarea
        id={textareaId}
        aria-invalid={error ? true : ariaInvalid}
        aria-describedby={
          [ariaDescribedBy, error && `${textareaId}-error`]
            .filter(Boolean)
            .join(' ') || undefined
        }
        className={cn(
          'h-22 w-full resize-none rounded-lg border p-3 text-sm leading-normal text-fg outline-none placeholder:text-fg-muted disabled:cursor-not-allowed disabled:text-fg-disabled',
          variant === 'filled' ? 'bg-fill' : 'bg-surface',
          error
            ? 'border-danger focus:ring-[0.5px] focus:ring-danger'
            : cn(
                variant === 'filled'
                  ? 'border-transparent'
                  : 'border-input-border',
                'focus:border-primary focus:ring-[0.5px] focus:ring-primary',
              ),
          className,
        )}
        {...props}
      />
    </FormField>
  );
};

export default Textarea;
