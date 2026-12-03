import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router';

import { useRefPreview } from '@/components/common/useRefPreview';
import { cn } from '@/lib/cn';

import type { RefPreview } from '@/components/common/useRefPreview';

interface RefCodeProps {
  // R-07 · I-02 · T-15
  label: string;
  // 화면에 이미 있는 내용이면 넘김 (없으면 올렸을 때 찾아 옴)
  preview?: RefPreview;
  className?: string;
}

// 잠깐 머물렀을 때만 띄움 (지나가는 마우스에 깜빡이지 않게)
const OPEN_DELAY_MS = 300;
const CLOSE_DELAY_MS = 120;
const CARD_WIDTH = 320;

// 번호 위에 커서를 올리거나 키보드로 가면 내용을 잠깐 띄우는 번호 표시
const RefCode = ({ label, preview, className }: RefCodeProps) => {
  const triggerRef = useRef<HTMLSpanElement>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const [position, setPosition] = useState<{
    top: number;
    left: number;
  } | null>(null);
  const cardId = useId();
  const isOpen = position !== null;

  const lookup = useRefPreview(label, isOpen && !preview);
  const content = preview ?? lookup.data ?? null;

  const clearTimer = () => window.clearTimeout(timerRef.current);
  useEffect(() => clearTimer, []);

  const open = () => {
    clearTimer();
    timerRef.current = window.setTimeout(() => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const left = Math.min(rect.left, window.innerWidth - CARD_WIDTH - 16);
      setPosition({ top: rect.bottom + 6, left: Math.max(16, left) });
    }, OPEN_DELAY_MS);
  };
  const close = () => {
    clearTimer();
    timerRef.current = window.setTimeout(
      () => setPosition(null),
      CLOSE_DELAY_MS,
    );
  };

  useEffect(() => {
    if (!isOpen) return;
    const hide = () => setPosition(null);
    window.addEventListener('scroll', hide, true);
    return () => window.removeEventListener('scroll', hide, true);
  }, [isOpen]);

  return (
    <>
      <span
        ref={triggerRef}
        tabIndex={0}
        aria-describedby={isOpen ? cardId : undefined}
        onMouseEnter={open}
        onMouseLeave={close}
        onFocus={open}
        onBlur={close}
        onKeyDown={(event) => event.key === 'Escape' && setPosition(null)}
        className={cn(
          'cursor-help rounded-sm font-mono underline decoration-fg-faint decoration-dotted underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
          className,
        )}
      >
        {label}
      </span>
      {isOpen &&
        createPortal(
          <div
            id={cardId}
            role="tooltip"
            onMouseEnter={clearTimer}
            onMouseLeave={close}
            style={{
              top: position.top,
              left: position.left,
              width: CARD_WIDTH,
            }}
            className="fixed z-50 flex flex-col gap-1 rounded-lg border border-line bg-surface px-3.5 py-3 text-[13px] leading-normal shadow-menu"
          >
            <span className="font-mono text-xs text-fg-sub">{label}</span>
            {content ? (
              <>
                <span className="text-fg">{content.title}</span>
                {content.to && (
                  <Link
                    to={content.to}
                    className="mt-1 self-start text-xs font-medium text-primary hover:underline"
                  >
                    열기
                  </Link>
                )}
              </>
            ) : (
              <span className="text-fg-sub">
                {lookup.isFetching ? '불러오는 중…' : '내용을 찾지 못했어요'}
              </span>
            )}
          </div>,
          document.body,
        )}
    </>
  );
};

export default RefCode;
