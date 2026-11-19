import { useState } from 'react';

import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import { filterChipClass } from '@/components/ui/filterChip';
import Popover from '@/components/ui/Popover';
import { cn } from '@/lib/cn';

export interface MultiFilterOption {
  value: string;
  label: string;
}

interface MultiFilterChipProps {
  label: string;
  options: MultiFilterOption[];
  // 고른 값 (비면 거르지 않음)
  values: string[];
  onChange: (values: string[]) => void;
}

const ITEM_CLASS =
  'flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-[13px] leading-normal hover:bg-subtle focus-visible:outline-2 focus-visible:outline-primary';

// 목록 필터 드롭다운 칩 (같은 종류 여러 값): '심각도 ▼' → 고르면 파란 칩 '심각도: 높음 · 보통'
// 체크 목록이라 눌러도 닫히지 않음. 맨 위 '전체'는 모두 해제
const MultiFilterChip = ({
  label,
  options,
  values,
  onChange,
}: MultiFilterChipProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const picked = options.filter((option) => values.includes(option.value));
  const toggle = (value: string) =>
    onChange(
      options
        .map((option) => option.value)
        .filter((item) =>
          item === value ? !values.includes(item) : values.includes(item),
        ),
    );

  return (
    <Popover
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      panelClassName="left-0 min-w-44 max-h-80 overflow-y-auto p-1.5"
      trigger={
        <button
          type="button"
          aria-expanded={isOpen}
          aria-label={`${label}, 현재 ${
            picked.length > 0
              ? picked.map((option) => option.label).join(', ')
              : '전체'
          }`}
          onClick={() => setIsOpen(!isOpen)}
          className={filterChipClass(picked.length > 0)}
        >
          <span className="max-w-60 truncate">
            {picked.length > 0
              ? `${label}: ${picked.map((option) => option.label).join(' · ')}`
              : label}
          </span>
          <ArrowDownIcon size={12} />
        </button>
      }
    >
      <button
        type="button"
        aria-pressed={picked.length === 0}
        onClick={() => onChange([])}
        className={cn(ITEM_CLASS, picked.length === 0 && 'font-medium')}
      >
        전체
        {picked.length === 0 && (
          <span aria-hidden="true" className="ml-auto pl-4">
            ✓
          </span>
        )}
      </button>
      {options.map((option) => {
        const isPicked = values.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isPicked}
            onClick={() => toggle(option.value)}
            className={ITEM_CLASS}
          >
            {option.label}
            {isPicked && (
              <span aria-hidden="true" className="ml-auto pl-4">
                ✓
              </span>
            )}
          </button>
        );
      })}
    </Popover>
  );
};

export default MultiFilterChip;
