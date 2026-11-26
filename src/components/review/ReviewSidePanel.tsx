import { useRef } from 'react';
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react';

import { cn } from '@/lib/cn';

export const PANEL_MIN_WIDTH = 320;
export const PANEL_MAX_WIDTH = 560;
const KEYBOARD_STEP = 16;

// 패널 첫째 줄과 그 오른쪽 버튼(접기 → · 목록 →). 목록 · 상세 · 새 버전 확인에서 같은 자리에 오게 같은 값
export const PANEL_TOP_ROW_CLASS = 'flex h-[22px] items-center gap-3';
export const PANEL_TOP_LINK_CLASS =
  'shrink-0 cursor-pointer text-[13px] leading-normal font-medium text-primary hover:underline';

// 접힌 패널에 세로로 보이는 개수 (04f: 문제 5 · 높음 3)
export interface CollapsedStat {
  label: string;
  value: number;
  tone: 'primary' | 'danger';
}

interface ReviewSidePanelProps {
  width: number;
  isCollapsed: boolean;
  collapsedLabel: string;
  collapsedStats?: CollapsedStat[];
  onWidthChange: (width: number) => void;
  onCollapsedChange: (isCollapsed: boolean) => void;
  children: ReactNode;
}

const clamp = (width: number) =>
  Math.min(PANEL_MAX_WIDTH, Math.max(PANEL_MIN_WIDTH, width));

// 원문 오른쪽 패널. 화면 오른쪽 끝에 붙은 카드, 왼쪽 경계를 끌어 320~560px로 너비 조절, 접으면 좁은 띠
const ReviewSidePanel = ({
  width,
  isCollapsed,
  collapsedLabel,
  collapsedStats = [],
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

  // 04f 접힌 패널: 흰 바탕 좁은 띠, 위에 펼치기 · 아래 개수
  if (isCollapsed) {
    return (
      <aside
        aria-label={collapsedLabel}
        className="sticky top-14 flex h-[calc(100vh-3.5rem)] w-16 shrink-0 flex-col items-center gap-2.5 border-l border-frame-line bg-surface pt-5"
      >
        <button
          type="button"
          aria-label={`${collapsedLabel} 패널 펼치기`}
          onClick={() => onCollapsedChange(false)}
          className="flex h-[52px] w-14 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg text-fg-sub hover:bg-subtle"
        >
          <span aria-hidden="true" className="text-lg leading-none">
            ‹
          </span>
          <span className="text-[11px] leading-normal">펼치기</span>
        </button>
        {collapsedStats.map((stat) => (
          <div
            key={stat.label}
            className="flex flex-col items-center leading-normal"
          >
            <span className="text-xs text-fg-sub">{stat.label}</span>
            <span
              className={cn(
                'text-lg font-semibold',
                stat.tone === 'danger' ? 'text-danger' : 'text-primary',
              )}
            >
              {stat.value}
            </span>
          </div>
        ))}
      </aside>
    );
  }

  return (
    <aside
      style={{ width }}
      // 접었다 펴는 패널이라 오른쪽 끝에 붙임 (왼쪽 · 위아래만 띄움)
      className="sticky top-14 flex h-[calc(100vh-3.5rem)] shrink-0 flex-col bg-tray py-2 pl-2"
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
      {/* 스크롤바는 숨김 (두꺼운 막대가 흰 칸을 따로 차지해서) */}
      <div className="flex-1 overflow-y-auto rounded-l-xl border border-r-0 border-frame-line bg-surface p-5 shadow-panel [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {children}
      </div>
    </aside>
  );
};

export default ReviewSidePanel;
