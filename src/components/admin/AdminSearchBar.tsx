import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';

import AdminPeriodFilter from '@/components/admin/AdminPeriodFilter';

import type { AdminListSearch } from '@/features/admin/types';

interface AdminSearchBarProps {
  search: AdminListSearch;
  // 무엇으로 찾는지 (화면 읽기 프로그램용, 칸 안에는 '검색'만)
  label: string;
  onKeywordChange: (keyword: string) => void;
  onPeriodChange: (from: string, to: string) => void;
  // 검색칸 오른쪽에 붙일 거르기 (종류 · 상태 · 정렬)
  filters?: ReactNode;
  // 검색어 · 기간 · 거르기 · 정렬 중 하나라도 걸려 있으면 초기화 버튼을 보여 줌
  isFiltered: boolean;
  onReset: () => void;
}

// 검색어는 입력을 멈추고 잠시 뒤에 보냄 (글자마다 요청하지 않게)
const SEARCH_DELAY_MS = 300;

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

const ResetIcon = () => (
  <svg
    aria-hidden="true"
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
    <path d="M3 3v5h5" />
  </svg>
);

// 운영 콘솔 목록 위 검색 줄: 검색칸 · 거르기 · 기간 칩 · 조건 초기화
const AdminSearchBar = ({
  search,
  label,
  onKeywordChange,
  onPeriodChange,
  filters,
  isFiltered,
  onReset,
}: AdminSearchBarProps) => {
  const [text, setText] = useState(search.keyword);

  // 뒤로 가기 · 조건 초기화로 주소가 바뀌면 검색칸도 따라감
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

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label className="flex h-8 w-72 items-center gap-2 rounded-lg border border-line bg-surface px-2.5 text-fg-sub focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-primary">
        <SearchIcon />
        <input
          type="search"
          value={text}
          placeholder="검색"
          aria-label={label}
          onChange={(event) => setText(event.target.value)}
          className="min-w-0 flex-1 bg-transparent text-[13px] leading-normal text-fg outline-none placeholder:text-fg-faint"
        />
      </label>
      {filters}
      <AdminPeriodFilter
        from={search.from}
        to={search.to}
        onChange={onPeriodChange}
      />
      {isFiltered && (
        <button
          type="button"
          onClick={onReset}
          className="ml-auto flex h-8 cursor-pointer items-center gap-1 rounded-lg px-2.5 text-[13px] leading-normal font-medium text-fg-sub hover:bg-secondary hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          <ResetIcon />
          조건 초기화
        </button>
      )}
    </div>
  );
};

export default AdminSearchBar;
