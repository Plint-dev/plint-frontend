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
  // md: 4줄 고정 · lg: 긴 글(10줄 이상, 세로로 늘릴 수 있음)
  size?: 'md' | 'lg';
  // maxLength가 있으면 칸 오른쪽 아래에 '0 / 2,000' (다 차면 빨강)
  showCount?: boolean;
}

const Textarea = ({
  variant = 'filled',
  label,
  error,
  isRequired,
  size = 'md',
  showCount = false,
  id,
  className,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  ...props
}: TextareaProps) => {
  const generatedId = useId();
  const textareaId = id ?? generatedId;
  const { maxLength, value } = props;
  const count = typeof value === 'string' ? value.length : 0;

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
          'w-full rounded-lg border p-3 text-sm leading-normal text-fg outline-none placeholder:text-fg-muted disabled:cursor-not-allowed disabled:text-fg-disabled',
          size === 'lg' ? 'min-h-60 resize-y' : 'h-22 resize-none',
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
      {showCount && maxLength !== undefined && (
        <p
          className={cn(
            'self-end text-xs leading-normal tabular-nums',
            count >= maxLength ? 'font-medium text-danger' : 'text-fg-muted',
          )}
        >
          {count.toLocaleString('ko-KR')} / {maxLength.toLocaleString('ko-KR')}
        </p>
      )}
    </FormField>
  );
};

export default Textarea;
