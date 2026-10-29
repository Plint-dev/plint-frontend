import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { FILTER_KINDS } from '@/components/requirement/requirementLabels';
import { cn } from '@/lib/cn';

import type {
  FilterKind,
  RequirementFilterValues,
} from '@/components/requirement/requirementLabels';

const KINDS = Object.keys(FILTER_KINDS) as FilterKind[];

const MENU_ITEM_CLASS =
  'flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left leading-normal hover:bg-subtle focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent';

interface PopoverProps {
  isOpen: boolean;
  onClose: () => void;
  trigger: ReactNode;
  children: ReactNode;
}

// 바깥을 누르거나 Esc를 누르면 닫히는 펼친 목록. 안에서 단계를 넘겨야 해서 Dropdown 대신 씀
const Popover = ({ isOpen, onClose, trigger, children }: PopoverProps) => {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) onClose();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return (
    <div ref={rootRef} className="relative">
      {trigger}
      {isOpen && (
        <div className="absolute top-full left-0 z-20 mt-2 flex w-[300px] flex-col rounded-xl border border-line bg-surface p-1.5 shadow-menu">
          {children}
        </div>
      )}
    </div>
  );
};

interface RequirementFiltersProps {
  values: RequirementFilterValues;
  onChange: (kind: FilterKind, value: string | undefined) => void;
}

// 08b + 필터 (이슈 · 변경 · 우선순위) → 고르면 검은 칩 (08d)
const RequirementFilters = ({ values, onChange }: RequirementFiltersProps) => {
  // 열린 목록: '+ 필터'면 add, 칩이면 그 종류
  const [openTarget, setOpenTarget] = useState<'add' | FilterKind | null>(null);
  const [addStep, setAddStep] = useState<FilterKind | null>(null);
  const close = useCallback(() => {
    setOpenTarget(null);
    setAddStep(null);
  }, []);

  const renderOptions = (kind: FilterKind) =>
    FILTER_KINDS[kind].options.map((option) => (
      <button
        key={option.value}
        type="button"
        aria-current={values[kind] === option.value || undefined}
        onClick={() => {
          onChange(kind, option.value);
          close();
        }}
        className={cn(MENU_ITEM_CLASS, 'text-[13px]')}
      >
        {option.label}
        {values[kind] === option.value && (
          <span aria-hidden="true" className="ml-auto">
            ✓
          </span>
        )}
      </button>
    ));

  return (
    <>
      {KINDS.filter((kind) => values[kind]).map((kind) => {
        const option = FILTER_KINDS[kind].options.find(
          (item) => item.value === values[kind],
        );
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
                  {FILTER_KINDS[kind].label}: {option?.label}
                </button>
                <button
                  type="button"
                  aria-label={`${FILTER_KINDS[kind].label} 필터 지우기`}
                  onClick={() => onChange(kind, undefined)}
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
            className={cn(
              'flex h-8 cursor-pointer items-center rounded-lg px-3 text-[13px] leading-normal text-fg-sub',
              openTarget === 'add'
                ? 'bg-surface text-fg outline-[1.5px] outline-fg'
                : 'bg-secondary',
            )}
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
                // 이미 칩으로 고른 조건은 다시 고를 수 없음 (칩에서 바꿈)
                disabled={Boolean(values[kind])}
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
