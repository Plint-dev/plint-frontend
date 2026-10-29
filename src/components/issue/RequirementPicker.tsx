import { useCallback, useState } from 'react';

import Popover from '@/components/ui/Popover';
import { MOCK_REQUIREMENTS } from '@/mocks/requirement';

interface RequirementPickerProps {
  selected: string[];
  onToggle: (label: string) => void;
  // 최대 개수에 닿으면 더 고르지 못하게 막고 안내
  isFull: boolean;
}

// TODO: 요구사항 검색 API(ISS-12) 연결. 삭제된 요구사항은 고를 수 없게 뺌
const CANDIDATES = MOCK_REQUIREMENTS.filter(
  (requirement) => requirement.change !== 'DELETED',
).sort((a, b) => a.id - b.id);

// 09f 이슈 올리기 · 관련 요구사항 + 추가
const RequirementPicker = ({
  selected,
  onToggle,
  isFull,
}: RequirementPickerProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const close = useCallback(() => setIsOpen(false), []);

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const results = CANDIDATES.filter((requirement) => {
    const target = `${requirement.label} ${requirement.text}`.toLowerCase();
    return words.every((word) => target.includes(word));
  });

  return (
    <Popover
      isOpen={isOpen}
      onClose={close}
      panelClassName="left-0 w-[400px] gap-1 p-2"
      trigger={
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
          className="cursor-pointer text-[13px] leading-normal font-medium text-primary"
        >
          + 추가
        </button>
      }
    >
      <input
        type="search"
        aria-label="요구사항 찾기"
        placeholder="R-번호나 문장으로 찾기"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        className="h-10 w-full rounded-lg border border-input-border bg-surface px-3 text-[13px] leading-normal outline-none placeholder:text-fg-muted focus:border-primary focus:ring-[0.5px] focus:ring-primary"
      />
      {words.length > 0 && results.length > 0 && (
        <p className="px-2 pt-1.5 pb-0.5 text-xs leading-normal text-fg-sub">
          {results.length}개 찾음
        </p>
      )}
      {isFull && (
        <p className="px-2 pt-1.5 text-xs leading-normal text-conflict">
          한 이슈에 관련된 요구사항은 최대 5개까지 지정할 수 있어요.
        </p>
      )}
      {results.length === 0 ? (
        <p className="px-2 py-4 text-[13px] leading-normal text-fg-sub">
          찾는 문장이 없어요. 기획서에 없는 문제면 비워 두고 올려도 돼요.
        </p>
      ) : (
        <ul className="flex max-h-[280px] flex-col overflow-y-auto">
          {results.map((requirement) => {
            const isChecked = selected.includes(requirement.label);
            return (
              <li key={requirement.id}>
                <label className="flex cursor-pointer gap-2.5 rounded-lg px-2 py-2 leading-normal hover:bg-primary-soft has-disabled:cursor-not-allowed has-disabled:opacity-40 has-disabled:hover:bg-transparent">
                  <input
                    type="checkbox"
                    checked={isChecked}
                    disabled={isFull && !isChecked}
                    onChange={() => onToggle(requirement.label)}
                    className="mt-0.5 size-4 shrink-0 cursor-pointer accent-primary disabled:cursor-not-allowed"
                  />
                  <span className="flex min-w-0 flex-col gap-0.5">
                    <span className="truncate text-[13px]">
                      <span className="mr-2 font-semibold">
                        {requirement.label}
                      </span>
                      {requirement.text}
                    </span>
                    <span className="text-xs text-fg-muted">
                      {requirement.section}
                    </span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      )}
    </Popover>
  );
};

export default RequirementPicker;
