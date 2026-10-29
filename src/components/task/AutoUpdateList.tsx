import { useState } from 'react';

import { cn } from '@/lib/cn';

import type { AutoChange, UpdateAutoGroup } from '@/mocks/task';

interface AutoUpdateListProps {
  groups: UpdateAutoGroup[];
  // 체크를 푼 항목은 이번 적용에서 빠짐
  enabledIds: number[];
  onToggle: (id: number) => void;
}

const CHANGE: Record<AutoChange, { label: string; dot: string; text: string }> =
  {
    ADD: { label: '추가', dot: 'bg-success', text: 'text-success' },
    MODIFY: { label: '수정', dot: 'bg-warning', text: 'text-warning' },
    DELETE: { label: '삭제', dot: 'bg-dot-gray', text: 'text-fg-sub' },
  };

const countText = (group: UpdateAutoGroup) =>
  (['MODIFY', 'DELETE', 'ADD'] as AutoChange[])
    .map((change) => ({
      change,
      count: group.items.filter((item) => item.change === change).length,
    }))
    .filter(({ count }) => count > 0)
    .map(({ change, count }) => `${CHANGE[change].label} ${count}`)
    .join(' · ');

// 10j 바로 적용해도 괜찮아요: 요구사항별로 펼쳐서 확인 (첫 묶음은 펼친 채로)
const AutoUpdateList = ({
  groups,
  enabledIds,
  onToggle,
}: AutoUpdateListProps) => {
  const [openGroups, setOpenGroups] = useState<string[]>(
    groups.slice(0, 1).map((group) => group.requirement),
  );

  return (
    <ul className="overflow-hidden rounded-xl bg-subtle">
      {groups.map((group) => {
        const isOpen = openGroups.includes(group.requirement);
        return (
          <li
            key={group.requirement}
            className="border-line text-[13px] leading-normal [&:not(:last-child)]:border-b"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() =>
                setOpenGroups(
                  isOpen
                    ? openGroups.filter((item) => item !== group.requirement)
                    : [...openGroups, group.requirement],
                )
              }
              className="flex w-full cursor-pointer items-center gap-3 px-4 py-3.5 text-left"
            >
              <span
                aria-hidden="true"
                className={cn(
                  'text-[10px] text-fg-sub transition-transform',
                  isOpen && 'rotate-90',
                )}
              >
                ▶
              </span>
              <span className="flex-1 text-sm font-medium">
                {group.requirement}
              </span>
              <span className="text-xs text-fg-sub">{countText(group)}</span>
            </button>
            {isOpen && (
              <ul className="flex flex-col gap-2 px-4 pb-4">
                {group.items.map((item) => (
                  <li key={item.id}>
                    <label className="flex cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={enabledIds.includes(item.id)}
                        onChange={() => onToggle(item.id)}
                        className="size-4 shrink-0 cursor-pointer accent-primary"
                      />
                      <span
                        className={cn(
                          'flex w-12 items-center gap-1.5 text-xs font-medium',
                          CHANGE[item.change].text,
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            'size-1.5 rounded-full',
                            CHANGE[item.change].dot,
                          )}
                        />
                        {CHANGE[item.change].label}
                      </span>
                      <span className="min-w-0 flex-1 truncate">
                        {item.taskLabel}{' '}
                        {item.before
                          ? `${item.before} → ${item.after}`
                          : item.after}
                      </span>
                    </label>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
};

export default AutoUpdateList;
