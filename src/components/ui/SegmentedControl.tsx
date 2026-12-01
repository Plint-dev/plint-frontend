import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  // 있으면 글자 대신 보여 줌. label은 화면 읽기 프로그램 · 마우스를 올렸을 때 이름으로
  icon?: ReactNode;
}

interface SegmentedControlProps<T extends string> {
  label: string;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  // 칸을 너비에 맞춰 똑같이 나눔 (패널의 미해결 · 해결 · 전체처럼)
  isFull?: boolean;
  // sm: 버전 비교 종류처럼 작은 묶음
  size?: 'md' | 'sm';
  // 바꿀 수 없게 고정 (키보드로도 못 바꿈)
  disabled?: boolean;
  className?: string;
}

// 회색 바탕 안에서 하나를 고르는 선택 묶음 (Figma '선택 묶음')
const SegmentedControl = <T extends string>({
  label,
  options,
  value,
  onChange,
  isFull = false,
  size = 'md',
  disabled = false,
  className,
}: SegmentedControlProps<T>) => {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'flex bg-secondary',
        size === 'md' ? 'rounded-[9px] p-[3px]' : 'rounded-lg p-0.5',
        isFull ? 'w-full' : 'w-fit',
        disabled && 'opacity-50',
        className,
      )}
    >
      {options.map((option) => {
        const isSelected = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected}
            aria-label={option.icon ? option.label : undefined}
            title={option.icon ? option.label : undefined}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex cursor-pointer items-center disabled:cursor-not-allowed justify-center leading-normal whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary',
              size === 'md'
                ? 'h-8 rounded-[7px] px-3.5 text-[13px]'
                : 'h-7 rounded-md px-2.5 text-xs',
              isFull && 'flex-1',
              isSelected
                ? 'bg-segment font-semibold text-fg'
                : 'text-fg-sub hover:text-fg',
            )}
          >
            {option.icon ?? option.label}
          </button>
        );
      })}
    </div>
  );
};

export default SegmentedControl;
