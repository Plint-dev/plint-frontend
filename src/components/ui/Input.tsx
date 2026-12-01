import { useId } from 'react';
import type { ComponentProps, ReactNode } from 'react';

import FormField from '@/components/ui/FormField';
import { cn } from '@/lib/cn';

type InputVariant = 'default' | 'filled' | 'dialog' | 'search';

interface InputProps extends ComponentProps<'input'> {
  variant?: InputVariant;
  label?: string;
  error?: string;
  // 꼭 채울 칸이면 이름 뒤 빨간 *
  isRequired?: boolean;
  hint?: string;
  // 칸 안 오른쪽 끝에 놓는 버튼 (예: 비밀번호 보기)
  trailing?: ReactNode;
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
  isRequired,
  hint,
  trailing,
  id,
  className,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  ...props
}: InputProps) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  // 메시지 없이 테두리만 빨갛게 할 때는 aria-invalid만 넘김 (예: 로그인 이메일 칸)
  const isInvalid =
    Boolean(error) || ariaInvalid === true || ariaInvalid === 'true';

  const input = (
    <input
      id={inputId}
      aria-invalid={isInvalid || ariaInvalid}
      aria-describedby={
        [
          ariaDescribedBy,
          error ? `${inputId}-error` : hint && `${inputId}-hint`,
        ]
          .filter(Boolean)
          .join(' ') || undefined
      }
      className={cn(
        'w-full border leading-normal text-fg outline-none placeholder:text-fg-muted disabled:cursor-not-allowed disabled:text-fg-disabled',
        BOX_CLASS[variant],
        // 글자가 버튼에 가리지 않게. Edge가 넣는 비밀번호 보기 버튼은 겹쳐서 숨김
        Boolean(trailing) && 'pr-11 [&::-ms-reveal]:hidden',
        // 포커스 1.5px = 테두리 1px + 링 0.5px (크기 변화 없음)
        isInvalid
          ? 'border-danger focus:ring-[0.5px] focus:ring-danger'
          : cn(
              BORDER_CLASS[variant],
              'focus:border-primary focus:ring-[0.5px] focus:ring-primary',
            ),
        className,
      )}
      {...props}
    />
  );

  return (
    <FormField
      id={inputId}
      label={label}
      error={error}
      hint={hint}
      isRequired={isRequired}
    >
      {trailing ? (
        <div className="relative">
          {input}
          <div className="absolute inset-y-0 right-1.5 flex items-center">
            {trailing}
          </div>
        </div>
      ) : (
        input
      )}
    </FormField>
  );
};

export default Input;
