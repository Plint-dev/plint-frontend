import { useRef } from 'react';
import type { KeyboardEvent } from 'react';

import { cn } from '@/lib/cn';

interface TabItem {
  value: string;
  label: string;
}

interface TabsProps {
  items: TabItem[];
  value: string;
  onChange: (value: string) => void;
  // 탭 목록 이름 (화면 읽기 프로그램용)
  label?: string;
  className?: string;
}

const Tabs = ({ items, value, onChange, label, className }: TabsProps) => {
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

  return (
    <div
      role="tablist"
      aria-label={label}
      className={cn('flex gap-6', className)}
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
              'flex cursor-pointer flex-col gap-2 text-sm leading-normal whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
              isActive ? 'font-semibold text-fg' : 'text-fg-sub',
            )}
          >
            {item.label}
            <span
              aria-hidden="true"
              className={cn('h-0.5 w-full', isActive && 'bg-fg')}
            />
          </button>
        );
      })}
    </div>
  );
};

export default Tabs;
