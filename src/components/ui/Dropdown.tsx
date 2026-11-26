import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface DropdownProps {
  trigger: ReactNode;
  triggerLabel?: string;
  triggerClassName?: string;
  align?: 'left' | 'right';
  // 펼친 목록의 최소 너비 (기본 min-w-50)
  widthClassName?: string;
  // 스크롤되는 패널(overflow) 안에서 쓸 때: 목록을 화면 기준(fixed)으로 띄워 패널에 잘리지 않게. 스크롤 · 창 크기가 바뀌면 닫음
  isFixed?: boolean;
  // 열려 있는 동안 뒤 화면 스크롤을 막음 (목록 위에서 휠을 굴려도 뒤 화면이 움직이지 않게)
  locksPageScroll?: boolean;
  // 바깥에서 열고 닫을 때 (없으면 혼자 관리)
  isOpen?: boolean;
  onOpenChange?: (isOpen: boolean) => void;
  children: ReactNode;
}

// 버튼 + 펼친 목록(disclosure). 항목을 고르거나 바깥을 누르거나 Esc를 누르면 닫힘
const Dropdown = ({
  trigger,
  triggerLabel,
  triggerClassName,
  align = 'left',
  widthClassName = 'min-w-50',
  isFixed = false,
  locksPageScroll = false,
  isOpen: controlledIsOpen,
  onOpenChange,
  children,
}: DropdownProps) => {
  const [innerIsOpen, setInnerIsOpen] = useState(false);
  const isOpen = controlledIsOpen ?? innerIsOpen;
  const setIsOpen = useCallback(
    (next: boolean) => {
      if (controlledIsOpen === undefined) setInnerIsOpen(next);
      onOpenChange?.(next);
    },
    [controlledIsOpen, onOpenChange],
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  // isFixed일 때 목록 위치 (열 때 버튼 위치로 계산)
  const [fixedPosition, setFixedPosition] = useState<{
    top: number;
    left?: number;
    right?: number;
  } | null>(null);

  const open = (next: boolean) => {
    if (next && isFixed && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setFixedPosition(
        align === 'right'
          ? { top: rect.bottom + 8, right: window.innerWidth - rect.right }
          : { top: rect.bottom + 8, left: rect.left },
      );
    }
    setIsOpen(next);
  };

  useEffect(() => {
    if (!isOpen || !isFixed) return;
    // 위치를 열 때 한 번만 잡으므로, 스크롤 · 창 크기가 바뀌면 어긋나지 않게 닫음
    const close = () => setIsOpen(false);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [isOpen, isFixed, setIsOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setIsOpen(false);
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setIsOpen(false);
      buttonRef.current?.focus();
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, setIsOpen]);

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-label={triggerLabel}
        aria-expanded={isOpen}
        aria-controls={panelId}
        onClick={() => open(!isOpen)}
        className={triggerClassName}
      >
        {trigger}
      </button>
      {isOpen && (
        <div
          id={panelId}
          onClick={(event) => {
            if (!(event.target as HTMLElement).closest('button')) return;
            // 고른 항목이 사라지면 포커스가 body로 튀므로 버튼으로 돌려줌.
            // 페이지가 바뀌는 항목이면 버튼도 사라져서 아무 일도 없음
            setIsOpen(false);
            buttonRef.current?.focus();
          }}
          style={isFixed && fixedPosition ? fixedPosition : undefined}
          // 전역 CSS(html:has([data-scroll-lock]))가 뒤 화면 스크롤을 끔
          data-scroll-lock={locksPageScroll || undefined}
          className={cn(
            'z-20 flex flex-col rounded-lg border border-line bg-surface p-1.5 shadow-menu',
            widthClassName,
            isFixed
              ? 'fixed'
              : cn(
                  'absolute top-full mt-2',
                  align === 'right' ? 'right-0' : 'left-0',
                ),
          )}
        >
          {children}
        </div>
      )}
    </div>
  );
};

export default Dropdown;
