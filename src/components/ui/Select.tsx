import { useId } from 'react';
import type { ComponentProps } from 'react';

import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import FormField from '@/components/ui/FormField';
import { cn } from '@/lib/cn';

type SelectVariant = 'chip' | 'dialog';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends Omit<
  ComponentProps<'select'>,
  'children' | 'value' | 'defaultValue' | 'multiple'
> {
  // 칩 색이 선택 값에 따라 바뀌어서 제어 컴포넌트로만 사용
  value: string;
  options: SelectOption[];
  variant?: SelectVariant;
  label?: string;
  error?: string;
  // 꼭 채울 칸이면 이름 뒤 빨간 *
  isRequired?: boolean;
}

// 목록은 브라우저 기본 select 사용 (Figma에 펼친 목록 디자인 없음)
const Select = ({
  options,
  variant = 'chip',
  label,
  error,
  isRequired,
  id,
  value,
  className,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  ...props
}: SelectProps) => {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const isChip = variant === 'chip';
  const hasValue = value !== '';

  return (
    <FormField
      id={selectId}
      label={label}
      isRequired={isRequired}
      error={error}
      className={isChip ? 'inline-flex max-w-full flex-col gap-1.5' : undefined}
    >
      <div className="relative inline-flex w-full">
        <select
          id={selectId}
          value={value}
          aria-invalid={error ? true : ariaInvalid}
          aria-describedby={
            [ariaDescribedBy, error && `${selectId}-error`]
              .filter(Boolean)
              .join(' ') || undefined
          }
          className={cn(
            'w-full cursor-pointer appearance-none leading-normal outline-none disabled:cursor-not-allowed disabled:text-fg-disabled',
            isChip
              ? cn(
                  // 글이 길면 칸 너비에서 줄임표로 (field-sizing은 글 길이만큼 늘어나 밖으로 삐져나감)
                  'h-8 max-w-full field-sizing-content truncate rounded-lg bg-secondary pr-7 pl-3 text-[13px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                  hasValue ? 'font-medium text-fg' : 'text-fg-sub',
                )
              : cn(
                  'h-10 rounded-[10px] border bg-surface pr-[30px] pl-3 text-sm text-fg',
                  error
                    ? 'border-danger focus:ring-[0.5px] focus:ring-danger'
                    : 'border-input-border focus:border-primary focus:ring-[0.5px] focus:ring-primary',
                ),
            className,
          )}
          {...props}
        >
          {/* 빈 값에 맞는 옵션이 없으면 브라우저가 첫 옵션을 선택된 것처럼 보여줌 */}
          {!hasValue && options.every((option) => option.value !== '') && (
            <option value="" hidden />
          )}
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <ArrowDownIcon
          size={isChip ? 12 : 14}
          className={cn(
            'pointer-events-none absolute top-1/2 right-3 -translate-y-1/2',
            isChip && !hasValue ? 'text-fg-sub' : 'text-fg',
          )}
        />
      </div>
    </FormField>
  );
};

export default Select;
