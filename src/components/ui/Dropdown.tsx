import { useCallback, useEffect, useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface DropdownProps {
  trigger: ReactNode;
  triggerLabel?: string;
  triggerClassName?: string;
  align?: 'left' | 'right';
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
        onClick={() => setIsOpen(!isOpen)}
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
          className={cn(
            'absolute top-full z-20 mt-2 flex min-w-50 flex-col rounded-lg border border-line bg-surface p-1.5 shadow-menu',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          {children}
        </div>
      )}
    </div>
  );
};

export default Dropdown;
