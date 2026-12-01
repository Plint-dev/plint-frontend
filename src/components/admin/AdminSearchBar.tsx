import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import { filterChipClass } from '@/components/ui/filterChip';
import { addDaysFromToday, todayInSeoul } from '@/lib/date';
import { cn } from '@/lib/cn';

import type { AdminListSearch } from '@/features/admin/types';

interface AdminSearchBarProps {
  search: AdminListSearch;
  // 검색칸 안내 (예: 작성자 이메일)
  placeholder: string;
  onKeywordChange: (keyword: string) => void;
  onPeriodChange: (from: string, to: string) => void;
  // 검색칸 오른쪽에 붙일 거르기 (종류 · 상태 · 정렬)
  filters?: ReactNode;
}

// 검색어는 입력을 멈추고 잠시 뒤에 보냄 (글자마다 요청하지 않게)
const SEARCH_DELAY_MS = 300;

// 오늘 · 7일 · 30일은 오늘까지 (서울 날짜)
const PRESETS = [
  { label: '오늘', days: 1 },
  { label: '7일', days: 7 },
  { label: '30일', days: 30 },
];

const DATE_INPUT_CLASS =
  'h-8 rounded-lg border border-line bg-surface px-2.5 text-[13px] leading-normal text-fg [color-scheme:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

const SearchIcon = () => (
  <svg
    aria-hidden="true"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
  >
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </svg>
);

// 운영 콘솔 목록 위 검색 줄: 검색칸 · 거르기 · 기간 (오늘 · 7일 · 30일 · 전체 · 직접 선택)
const AdminSearchBar = ({
  search,
  placeholder,
  onKeywordChange,
  onPeriodChange,
  filters,
}: AdminSearchBarProps) => {
  const [text, setText] = useState(search.keyword);

  // 뒤로 가기 · 조건 지우기로 주소가 바뀌면 검색칸도 따라감
  const [syncedKeyword, setSyncedKeyword] = useState(search.keyword);
  if (search.keyword !== syncedKeyword) {
    setSyncedKeyword(search.keyword);
    setText(search.keyword);
  }

  useEffect(() => {
    if (text.trim() === search.keyword) return;
    const timer = window.setTimeout(
      () => onKeywordChange(text),
      SEARCH_DELAY_MS,
    );
    return () => window.clearTimeout(timer);
  }, [text, search.keyword, onKeywordChange]);

  const today = todayInSeoul();
  const activePreset = PRESETS.find(
    (preset) =>
      search.to === today && search.from === addDaysFromToday(1 - preset.days),
  );
  const isAll = !search.from && !search.to;

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="flex h-8 w-72 items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-fg-sub focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary">
        <SearchIcon />
        <input
          type="search"
          value={text}
          placeholder={placeholder}
          aria-label={placeholder}
          onChange={(event) => setText(event.target.value)}
          className="min-w-0 flex-1 bg-transparent text-[13px] leading-normal text-fg outline-none placeholder:text-fg-faint"
        />
      </label>
      {filters}

      <div
        role="group"
        aria-label="기간"
        className="ml-auto flex flex-wrap items-center gap-2"
      >
        {PRESETS.map((preset) => (
          <button
            key={preset.label}
            type="button"
            aria-pressed={activePreset === preset}
            onClick={() =>
              onPeriodChange(addDaysFromToday(1 - preset.days), today)
            }
            className={filterChipClass(activePreset === preset)}
          >
            {preset.label}
          </button>
        ))}
        <button
          type="button"
          aria-pressed={isAll}
          onClick={() => onPeriodChange('', '')}
          className={filterChipClass(false)}
        >
          전체
        </button>
        <input
          type="date"
          aria-label="시작일"
          value={search.from}
          max={search.to || today}
          onChange={(event) => onPeriodChange(event.target.value, search.to)}
          className={cn(
            DATE_INPUT_CLASS,
            search.from && !activePreset && 'border-primary',
          )}
        />
        <span aria-hidden="true" className="text-[13px] text-fg-sub">
          ~
        </span>
        <input
          type="date"
          aria-label="종료일"
          value={search.to}
          min={search.from || undefined}
          max={today}
          onChange={(event) => onPeriodChange(search.from, event.target.value)}
          className={cn(
            DATE_INPUT_CLASS,
            search.to && !activePreset && 'border-primary',
          )}
        />
      </div>
    </div>
  );
};

export default AdminSearchBar;
