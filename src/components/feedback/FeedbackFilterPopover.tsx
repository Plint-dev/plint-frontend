import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Popover from '@/components/ui/Popover';
import { filterChipClass } from '@/components/ui/filterChip';

import type { ReactNode } from 'react';

interface FilterOption<T extends string> {
  value: T;
  label: ReactNode;
  // 모르면 숫자를 빼고 보여 줌
  count?: number;
}

interface FeedbackFilterPopoverProps<T extends string> {
  label: string;
  options: FilterOption<T>[];
  values: T[];
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onChange: (values: T[]) => void;
}

// 13b 분류 필터 · 13c 출처 필터 (여러 개 고르기)
const FeedbackFilterPopover = <T extends string>({
  label,
  options,
  values,
  isOpen,
  onToggle,
  onClose,
  onChange,
}: FeedbackFilterPopoverProps<T>) => {
  const isAll = values.length === options.length;
  return (
    <Popover
      isOpen={isOpen}
      onClose={onClose}
      panelClassName="left-0 w-[168px] p-1.5"
      trigger={
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={onToggle}
          className={filterChipClass(!isAll)}
        >
          {isAll ? label : `${label} ${values.length}`}
          <ArrowDownIcon size={12} />
        </button>
      }
    >
      {options.map((option) => (
        <label
          key={option.value}
          className="flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2 text-[13px] leading-normal hover:bg-subtle"
        >
          <input
            type="checkbox"
            checked={values.includes(option.value)}
            onChange={() =>
              onChange(
                values.includes(option.value)
                  ? values.filter((value) => value !== option.value)
                  : options
                      .map((item) => item.value)
                      .filter(
                        (value) =>
                          value === option.value || values.includes(value),
                      ),
              )
            }
            className="size-4 shrink-0 cursor-pointer accent-primary"
          />
          <span className="flex-1">{option.label}</span>
          {option.count !== undefined && (
            <span className="text-xs text-fg-sub">{option.count}</span>
          )}
        </label>
      ))}
    </Popover>
  );
};

export default FeedbackFilterPopover;
