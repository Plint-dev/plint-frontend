import { useRef } from 'react';
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react';

import { cn } from '@/lib/cn';

export const PANEL_MIN_WIDTH = 320;
export const PANEL_MAX_WIDTH = 560;
const KEYBOARD_STEP = 16;

interface ReviewSidePanelProps {
  width: number;
  isCollapsed: boolean;
  collapsedLabel: string;
  onWidthChange: (width: number) => void;
  onCollapsedChange: (isCollapsed: boolean) => void;
  children: ReactNode;
}

const clamp = (width: number) =>
  Math.min(PANEL_MAX_WIDTH, Math.max(PANEL_MIN_WIDTH, width));

// 원문 오른쪽 패널. 트레이 위에 떠 있는 카드, 왼쪽 경계를 끌어 320~560px로 너비 조절, 접으면 좁은 띠
const ReviewSidePanel = ({
  width,
  isCollapsed,
  collapsedLabel,
  onWidthChange,
  onCollapsedChange,
  children,
}: ReviewSidePanelProps) => {
  const dragRef = useRef<{ startX: number; startWidth: number } | null>(null);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = { startX: event.clientX, startWidth: width };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    // 왼쪽으로 끌수록 넓어짐
    onWidthChange(clamp(drag.startWidth + drag.startX - event.clientX));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const delta = { ArrowLeft: KEYBOARD_STEP, ArrowRight: -KEYBOARD_STEP }[
      event.key
    ];
    if (delta === undefined) return;
    event.preventDefault();
    onWidthChange(clamp(width + delta));
  };

  if (isCollapsed) {
    return (
      <aside className="sticky top-14 flex h-[calc(100vh-3.5rem)] w-11 shrink-0 flex-col items-center bg-tray py-5">
        <button
          type="button"
          aria-label={`${collapsedLabel} 패널 펼치기`}
          onClick={() => onCollapsedChange(false)}
          className="flex h-11 w-9 cursor-pointer items-center justify-center rounded-lg text-lg font-medium text-fg-sub hover:bg-secondary"
        >
          «
        </button>
        <p className="mt-2 text-xs leading-normal text-fg-sub [writing-mode:vertical-rl]">
          {collapsedLabel}
        </p>
      </aside>
    );
  }

  return (
    <aside
      style={{ width }}
      className="sticky top-14 flex h-[calc(100vh-3.5rem)] shrink-0 flex-col bg-tray p-4"
    >
      <div
        role="separator"
        aria-orientation="vertical"
        aria-label="패널 너비 조절"
        aria-valuenow={width}
        aria-valuemin={PANEL_MIN_WIDTH}
        aria-valuemax={PANEL_MAX_WIDTH}
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={() => {
          dragRef.current = null;
        }}
        onKeyDown={handleKeyDown}
        className={cn(
          'absolute top-0 -left-1 z-10 h-full w-2 cursor-col-resize touch-none',
          'hover:bg-primary/20 focus-visible:bg-primary/30 focus-visible:outline-none',
        )}
      />
      <div className="flex-1 overflow-y-auto rounded-xl border border-panel-border bg-surface p-5 shadow-panel">
        {children}
      </div>
    </aside>
  );
};

export default ReviewSidePanel;
