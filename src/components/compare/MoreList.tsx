import { useState } from 'react';
import type { ReactNode } from 'react';

import ArrowDownIcon from '@/components/ui/ArrowDownIcon';

interface MoreListProps<T> {
  items: T[];
  // 처음에 보여 줄 개수. 나머지는 'N개 더 보기'로 펼침
  limit: number;
  renderItem: (item: T) => ReactNode;
}

// 버전 비교의 회색 목록 상자 (바뀐 요구사항 · 새로 생긴 이슈)
const MoreList = <T,>({ items, limit, renderItem }: MoreListProps<T>) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const hiddenCount = items.length - limit;
  const visibleItems = isExpanded ? items : items.slice(0, limit);

  return (
    <div className="overflow-hidden rounded-xl bg-subtle">
      <ul className="flex flex-col">{visibleItems.map(renderItem)}</ul>
      {hiddenCount > 0 && (
        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((prev) => !prev)}
          className="flex w-full cursor-pointer items-center gap-1 border-t border-line px-4 py-3 text-[13px] leading-normal font-medium text-primary"
        >
          {isExpanded ? '접기' : `${hiddenCount}개 더 보기`}
          <ArrowDownIcon
            size={12}
            className={isExpanded ? 'rotate-180' : undefined}
          />
        </button>
      )}
    </div>
  );
};

export default MoreList;
