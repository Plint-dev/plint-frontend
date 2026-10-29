import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface PopoverProps {
  isOpen: boolean;
  onClose: () => void;
  trigger: ReactNode;
  // 펼친 목록의 너비 · 위치 · 안쪽 여백
  panelClassName?: string;
  children: ReactNode;
}

// 바깥을 누르거나 Esc를 누르면 닫히는 펼친 목록. 안에서 단계를 넘기거나 여러 개를 고를 때 Dropdown 대신 씀
const Popover = ({
  isOpen,
  onClose,
  trigger,
  panelClassName,
  children,
}: PopoverProps) => {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) onClose();
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      // 창(dialog) 안에서 열렸으면 창은 그대로 두고 목록만 닫음
      event.preventDefault();
      onClose();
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
        <div
          className={cn(
            'absolute top-full z-20 mt-2 flex flex-col rounded-xl border border-line bg-surface shadow-menu',
            panelClassName ?? 'left-0 w-[300px] p-1.5',
          )}
        >
          {children}
        </div>
      )}
    </div>
  );
};

export default Popover;
