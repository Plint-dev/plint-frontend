import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent } from 'react';

import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import { FILTER_CHIP_CLASS } from '@/components/ui/filterChip';
import FormField from '@/components/ui/FormField';
import { cn } from '@/lib/cn';

// chip: 회색 칩 · dialog: 입력칸 · filter: 목록 화면 필터 줄 칩 (filterChip과 같은 모양)
type SelectVariant = 'chip' | 'dialog' | 'filter';

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps {
  // 칩 색이 선택 값에 따라 바뀌어서 제어 컴포넌트로만 사용
  value: string;
  options: SelectOption[];
  onChange: (value: string) => void;
  variant?: SelectVariant;
  label?: string;
  error?: string;
  // 꼭 채울 칸이면 이름 뒤 빨간 *
  isRequired?: boolean;
  // 값이 비었을 때 버튼 글
  placeholder?: string;
  id?: string;
  disabled?: boolean;
  className?: string;
  'aria-label'?: string;
  'aria-invalid'?: boolean;
  'aria-describedby'?: string;
}

// 목록과 버튼 사이 · 화면 끝과의 여백
const GAP = 8;
// 펼친 목록 최대 높이 (max-h-72)
const PANEL_MAX_HEIGHT = 288;

// 값 하나 고르기. 브라우저 기본 목록 대신 화면 공통 드롭다운(Dropdown과 같은 모양)으로 펼침
// 목록은 화면 기준(fixed)으로 띄워 스크롤 패널 · 창(dialog) 안에서도 잘리지 않고, 아래 자리가 모자라면 위로 펼침
const Select = ({
  options,
  onChange,
  variant = 'chip',
  label,
  error,
  isRequired,
  placeholder = '선택',
  id,
  value,
  disabled = false,
  className,
  'aria-label': ariaLabel,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
}: SelectProps) => {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const listId = `${selectId}-list`;
  const isChip = variant !== 'dialog';
  const selected = options.find((option) => option.value === value);
  // 빈 값('전체' 등)은 고른 칩 색을 쓰지 않음. 빈 값에 맞는 항목이 있으면 그 이름을 보여 줌
  const hasValue = value !== '' && selected !== undefined;

  const [isOpen, setIsOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLUListElement>(null);
  const [position, setPosition] = useState<{
    top: number;
    left: number;
    minWidth: number;
  } | null>(null);

  // 버튼 위치에 맞춰 목록을 놓음. 조상에 transform이 있으면 fixed 기준이 달라져 실제 위치와의 차이만큼 보정
  const place = () => {
    const button = buttonRef.current;
    const panel = panelRef.current;
    if (!button || !panel) return;
    const rect = button.getBoundingClientRect();
    const height = Math.min(panel.scrollHeight, PANEL_MAX_HEIGHT);
    const spaceBelow = window.innerHeight - rect.bottom - GAP * 2;
    const opensUp = spaceBelow < height && rect.top - GAP * 2 > spaceBelow;
    const wantedTop = opensUp ? rect.top - GAP - height : rect.bottom + GAP;
    const wantedLeft = Math.max(
      GAP,
      Math.min(rect.left, window.innerWidth - panel.offsetWidth - GAP),
    );
    panel.style.top = `${wantedTop}px`;
    panel.style.left = `${wantedLeft}px`;
    const actual = panel.getBoundingClientRect();
    setPosition({
      top: wantedTop + (wantedTop - actual.top),
      left: wantedLeft + (wantedLeft - actual.left),
      minWidth: rect.width,
    });
  };

  useLayoutEffect(() => {
    if (!isOpen) return;
    place();
    // 고른 항목에 포커스 (없으면 첫 항목) · 보이게 스크롤
    const items = panelRef.current?.querySelectorAll<HTMLButtonElement>(
      'button[role="option"]',
    );
    const index = options.findIndex((option) => option.value === value);
    const item = items?.[Math.max(index, 0)];
    item?.focus({ preventScroll: true });
    item?.scrollIntoView({ block: 'nearest' });
    // 열 때 한 번만 맞춤 (값 · 목록이 바뀌는 동안 다시 잡지 않음)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    // 바깥이 스크롤되거나 창 크기가 바뀌면 버튼을 따라감 (목록 안 스크롤은 무시)
    const handleMove = (event: Event) => {
      if (panelRef.current?.contains(event.target as Node)) return;
      place();
    };
    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('scroll', handleMove, true);
    window.addEventListener('resize', handleMove);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('scroll', handleMove, true);
      window.removeEventListener('resize', handleMove);
    };
  }, [isOpen]);

  const close = () => {
    setIsOpen(false);
    buttonRef.current?.focus();
  };

  const pick = (next: string) => {
    if (next !== value) onChange(next);
    close();
  };

  // 목록 안 키보드: 위 · 아래 · 처음 · 끝으로 이동, Esc로 닫기 (Enter · Space는 버튼 기본 동작으로 고름)
  const handleListKeyDown = (event: ReactKeyboardEvent<HTMLUListElement>) => {
    const items = [
      ...(panelRef.current?.querySelectorAll<HTMLButtonElement>(
        'button[role="option"]',
      ) ?? []),
    ];
    const current = items.indexOf(document.activeElement as HTMLButtonElement);
    const move = (index: number) => {
      event.preventDefault();
      items[Math.max(0, Math.min(items.length - 1, index))]?.focus();
    };
    if (event.key === 'ArrowDown') move(current + 1);
    else if (event.key === 'ArrowUp') move(current - 1);
    else if (event.key === 'Home') move(0);
    else if (event.key === 'End') move(items.length - 1);
    else if (event.key === 'Escape') {
      // 창(dialog) 안에서 열렸으면 창은 그대로 두고 목록만 닫음
      event.preventDefault();
      event.stopPropagation();
      close();
    } else if (event.key === 'Tab') setIsOpen(false);
  };

  return (
    <FormField
      id={selectId}
      label={label}
      isRequired={isRequired}
      error={error}
      className={isChip ? 'inline-flex max-w-full flex-col gap-1.5' : undefined}
    >
      <div ref={rootRef} className="relative inline-flex w-full">
        <button
          ref={buttonRef}
          id={selectId}
          type="button"
          disabled={disabled}
          aria-label={ariaLabel}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          aria-controls={isOpen ? listId : undefined}
          aria-invalid={error ? true : ariaInvalid}
          aria-describedby={
            [ariaDescribedBy, error && `${selectId}-error`]
              .filter(Boolean)
              .join(' ') || undefined
          }
          onClick={() => setIsOpen(!isOpen)}
          onKeyDown={(event) => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              setIsOpen(true);
            }
          }}
          className={cn(
            'flex w-full cursor-pointer items-center text-left leading-normal outline-none disabled:cursor-not-allowed disabled:text-fg-disabled',
            variant === 'filter'
              ? cn(FILTER_CHIP_CLASS, 'max-w-full pr-7')
              : isChip
                ? cn(
                    'h-8 max-w-full rounded-lg bg-secondary pr-7 pl-3 text-[13px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
                    hasValue ? 'font-medium text-fg' : 'text-fg-sub',
                  )
                : cn(
                    'h-10 rounded-[10px] border bg-surface pr-[30px] pl-3 text-sm',
                    selected ? 'text-fg' : 'text-fg-sub',
                    error
                      ? 'border-danger focus:ring-[0.5px] focus:ring-danger'
                      : 'border-input-border focus:border-primary focus:ring-[0.5px] focus:ring-primary',
                    isOpen &&
                      !error &&
                      'border-primary ring-[0.5px] ring-primary',
                  ),
            className,
          )}
        >
          {/* 글이 길면 칸 너비에서 줄임표로 */}
          <span className="truncate">
            {selected?.label ?? placeholder}
          </span>
        </button>
        <ArrowDownIcon
          size={isChip ? 12 : 14}
          className={cn(
            'pointer-events-none absolute top-1/2 right-3 -translate-y-1/2',
            disabled
              ? 'text-fg-disabled'
              : isChip && !hasValue
                ? 'text-fg-sub'
                : 'text-fg',
          )}
        />
        {isOpen && (
          <ul
            ref={panelRef}
            id={listId}
            role="listbox"
            aria-label={ariaLabel ?? label}
            onKeyDown={handleListKeyDown}
            style={
              position
                ? {
                    top: position.top,
                    left: position.left,
                    minWidth: position.minWidth,
                  }
                : { visibility: 'hidden' }
            }
            className="fixed z-30 flex max-h-72 max-w-[320px] flex-col overflow-y-auto rounded-lg border border-line bg-surface p-1.5 shadow-menu"
          >
            {options.length === 0 ? (
              <li className="px-2.5 py-2 text-[13px] leading-normal text-fg-sub">
                고를 항목이 없어요
              </li>
            ) : (
              options.map((option) => {
                const isSelected = option.value === value;
                return (
                  <li key={option.value}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => pick(option.value)}
                      className={cn(
                        'flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-[13px] leading-normal whitespace-nowrap text-fg hover:bg-subtle focus-visible:bg-subtle focus-visible:outline-none',
                        isSelected && 'font-medium',
                      )}
                    >
                      <span className="truncate">{option.label}</span>
                      {isSelected && (
                        <span aria-hidden="true" className="ml-auto pl-4">
                          ✓
                        </span>
                      )}
                    </button>
                  </li>
                );
              })
            )}
          </ul>
        )}
      </div>
    </FormField>
  );
};

export default Select;
