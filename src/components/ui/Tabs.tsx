import { useRef } from 'react';
import type { KeyboardEvent, ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface TabItem {
  value: string;
  label: ReactNode;
  // 이름 뒤 개수. 자릿수가 바뀌어도(4 → 41) 탭 폭이 덜 흔들리게 두 자리 폭을 잡아 둠
  count?: number;
}

interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (value: string) => void;
  // 탭 목록 이름 (화면 읽기 프로그램용)
  label?: string;
  className?: string;
  // 아래 선. 화면 윗부분(PageTop) 맨 아래에 놓이면 그 선과 겹치지 않게 끔
  hasLine?: boolean;
}

const renderLabel = (item: TabItem) =>
  item.count === undefined ? (
    item.label
  ) : (
    <>
      {item.label}{' '}
      <span className="inline-block min-w-[2ch] text-left tabular-nums">
        {item.count}
      </span>
    </>
  );

const Tabs = ({
  items,
  value,
  onChange,
  label,
  className,
  hasLine = true,
}: TabsProps) => {
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // 탭 목록은 Tab 키로 한 번만 들어가고, 안에서는 화살표 · Home · End로 이동
  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const currentIndex = items.findIndex((item) => item.value === value);
    const lastIndex = items.length - 1;
    const nextIndex = {
      ArrowRight: currentIndex === lastIndex ? 0 : currentIndex + 1,
      ArrowLeft: currentIndex === 0 ? lastIndex : currentIndex - 1,
      Home: 0,
      End: lastIndex,
    }[event.key];

    if (nextIndex === undefined) return;

    event.preventDefault();
    tabRefs.current[nextIndex]?.focus();
    onChange(items[nextIndex].value);
  };

  // 탭 줄 아래 선은 끝까지 이어지고, 선택된 탭이 그 위를 덮어 끊겨 보임 (인덱스 탭)
  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn('flex gap-1', hasLine && 'border-b border-line', className)}
    >
      {items.map((item, index) => {
        const isActive = item.value === value;

        return (
          <button
            key={item.value}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            type="button"
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => onChange(item.value)}
            onKeyDown={handleKeyDown}
            className={cn(
              '-mb-px cursor-pointer rounded-t-[10px] border border-b-0 px-5 py-[11px] text-sm leading-normal whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
              isActive
                ? 'border-line bg-surface font-bold text-fg'
                : 'border-transparent font-medium text-fg-sub',
            )}
          >
            {/* 고른 탭만 굵어서 폭이 바뀌지 않게, 굵은 글씨 폭을 미리 잡아 둔 칸에 그림 */}
            <span className="inline-grid">
              <span className="col-start-1 row-start-1">
                {renderLabel(item)}
              </span>
              <span
                aria-hidden="true"
                className="invisible col-start-1 row-start-1 font-bold"
              >
                {renderLabel(item)}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default Tabs;
