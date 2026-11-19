import { useCallback, useState } from 'react';

import { FILTER_KINDS } from '@/components/requirement/requirementLabels';
import Popover from '@/components/ui/Popover';
import { filterChipClass } from '@/components/ui/filterChip';
import { cn } from '@/lib/cn';

import type {
  FilterKind,
  RequirementFilterValues,
} from '@/components/requirement/requirementLabels';

const KINDS = Object.keys(FILTER_KINDS) as FilterKind[];

const MENU_ITEM_CLASS =
  'flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left leading-normal hover:bg-subtle focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent';

interface RequirementFiltersProps {
  values: RequirementFilterValues;
  // 그 종류에서 고른 값 전체 (비면 그 종류 필터 없음)
  onChange: (kind: FilterKind, values: string[]) => void;
}

// 08b + 필터 (변경 · 우선순위) → 고르면 종류마다 검은 칩 하나 (08d)
// 같은 종류에서 여러 값을 고를 수 있음: 목록은 체크 목록이라 눌러도 닫히지 않음
const RequirementFilters = ({ values, onChange }: RequirementFiltersProps) => {
  // 열린 목록: '+ 필터'면 add, 칩이면 그 종류
  const [openTarget, setOpenTarget] = useState<'add' | FilterKind | null>(null);
  const [addStep, setAddStep] = useState<FilterKind | null>(null);
  const close = useCallback(() => {
    setOpenTarget(null);
    setAddStep(null);
  }, []);

  // 고른 값은 ✓, 다시 누르면 해제. 순서는 목록 순서대로
  const renderOptions = (kind: FilterKind) => {
    const picked = values[kind] ?? [];
    return FILTER_KINDS[kind].options.map((option) => {
      const isPicked = picked.includes(option.value);
      return (
        <button
          key={option.value}
          type="button"
          aria-pressed={isPicked}
          onClick={() =>
            onChange(
              kind,
              FILTER_KINDS[kind].options
                .map((item) => item.value)
                .filter((value) =>
                  value === option.value ? !isPicked : picked.includes(value),
                ),
            )
          }
          className={cn(MENU_ITEM_CLASS, 'min-w-40 text-[13px]')}
        >
          {option.label}
          {isPicked && (
            <span aria-hidden="true" className="ml-auto">
              ✓
            </span>
          )}
        </button>
      );
    });
  };

  return (
    <>
      {KINDS.filter((kind) => (values[kind] ?? []).length > 0).map((kind) => {
        const pickedLabels = FILTER_KINDS[kind].options
          .filter((item) => values[kind]?.includes(item.value))
          .map((item) => item.label)
          .join(' · ');
        return (
          <Popover
            key={kind}
            isOpen={openTarget === kind}
            onClose={close}
            trigger={
              <span className="flex h-8 items-center rounded-lg bg-dark text-[13px] leading-normal text-white">
                <button
                  type="button"
                  aria-expanded={openTarget === kind}
                  onClick={() =>
                    setOpenTarget(openTarget === kind ? null : kind)
                  }
                  className="cursor-pointer py-1 pl-3"
                >
                  {FILTER_KINDS[kind].label}: {pickedLabels}
                </button>
                <button
                  type="button"
                  aria-label={`${FILTER_KINDS[kind].label} 필터 지우기`}
                  onClick={() => onChange(kind, [])}
                  className="flex h-full cursor-pointer items-center pr-2.5 pl-2"
                >
                  <span aria-hidden="true" className="text-sm">
                    ✕
                  </span>
                </button>
              </span>
            }
          >
            {renderOptions(kind)}
          </Popover>
        );
      })}

      <Popover
        isOpen={openTarget === 'add'}
        onClose={close}
        trigger={
          <button
            type="button"
            aria-expanded={openTarget === 'add'}
            onClick={() =>
              openTarget === 'add' ? close() : setOpenTarget('add')
            }
            className={filterChipClass()}
          >
            + 필터
          </button>
        }
      >
        {addStep ? (
          <>
            <button
              type="button"
              onClick={() => setAddStep(null)}
              className={cn(MENU_ITEM_CLASS, 'text-xs text-fg-sub')}
            >
              ‹ {FILTER_KINDS[addStep].label}
            </button>
            {renderOptions(addStep)}
          </>
        ) : (
          <>
            <p className="px-2.5 pt-1 pb-1.5 text-xs leading-normal text-fg-sub">
              필터 추가
            </p>
            {KINDS.map((kind) => (
              <button
                key={kind}
                type="button"
                // 이미 고른 종류도 다시 들어가 값을 더하거나 뺄 수 있음
                onClick={() => setAddStep(kind)}
                className={cn(MENU_ITEM_CLASS, 'py-2.5')}
              >
                <span className="flex flex-1 flex-col gap-0.5">
                  <span className="text-sm font-medium">
                    {FILTER_KINDS[kind].label}
                  </span>
                  <span className="text-xs text-fg-muted">
                    {FILTER_KINDS[kind].description}
                  </span>
                </span>
                <span aria-hidden="true" className="text-fg-muted">
                  ›
                </span>
              </button>
            ))}
          </>
        )}
      </Popover>
    </>
  );
};

export default RequirementFilters;
