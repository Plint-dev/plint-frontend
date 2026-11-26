import { useState } from 'react';

import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import { filterChipClass } from '@/components/ui/filterChip';
import Popover from '@/components/ui/Popover';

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
  'flex h-9 w-full cursor-pointer items-center gap-2.5 rounded-md px-2 text-left text-[13px] leading-normal whitespace-nowrap hover:bg-subtle';

const CHECKBOX_CLASS = 'size-4 shrink-0 cursor-pointer accent-dark';

// 목록 필터 드롭다운 칩 (같은 종류 여러 값): '심각도 ▼' → 고르면 파란 칩 '심각도: 높음 · 보통'
// 체크박스 목록이라 눌러도 닫히지 않음. 맨 위 '전체'는 모두 해제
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
      {/* 체크박스라 여러 개 고를 수 있는 게 보임. '전체'는 모두 해제 */}
      <label className={ITEM_CLASS}>
        <input
          type="checkbox"
          checked={picked.length === 0}
          onChange={() => onChange([])}
          className={CHECKBOX_CLASS}
        />
        전체
      </label>
      <hr className="my-1 border-line" />
      {options.map((option) => (
        <label key={option.value} className={ITEM_CLASS}>
          <input
            type="checkbox"
            checked={values.includes(option.value)}
            onChange={() => toggle(option.value)}
            className={CHECKBOX_CLASS}
          />
          {option.label}
        </label>
      ))}
    </Popover>
  );
};

export default MultiFilterChip;
