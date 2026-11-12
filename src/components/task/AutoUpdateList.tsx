import { useState } from 'react';

import { cn } from '@/lib/cn';

import type {
  TaskUpdateAutoItem,
  TaskUpdateChange,
  TaskUpdateDetail,
} from '@/features/task/types';

type AutoGroup = TaskUpdateDetail['auto'][number];

interface AutoUpdateListProps {
  groups: AutoGroup[];
  // 체크를 풀면 이번 적용에서 빠짐 (서버에 SKIPPED로 남음)
  onToggle: (item: TaskUpdateAutoItem) => void;
  isSaving: boolean;
}

const NO_REQUIREMENT_LABEL = '연결 요구사항 없음';

const groupKey = (group: AutoGroup) =>
  group.requirement?.requirementId ?? 'none';

const groupLabel = (group: AutoGroup) =>
  group.requirement
    ? `${group.requirement.label} ${group.requirement.text}`
    : NO_REQUIREMENT_LABEL;

const CHANGE: Record<
  TaskUpdateChange,
  { label: string; dot: string; text: string }
> = {
  ADD: { label: '추가', dot: 'bg-success', text: 'text-success' },
  MODIFY: { label: '수정', dot: 'bg-warning', text: 'text-warning' },
  DELETE: { label: '삭제', dot: 'bg-dot-gray', text: 'text-fg-sub' },
};

const countText = (group: AutoGroup) =>
  (['MODIFY', 'DELETE', 'ADD'] as TaskUpdateChange[])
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
  onToggle,
  isSaving,
}: AutoUpdateListProps) => {
  const [openGroups, setOpenGroups] = useState<(number | 'none')[]>(
    groups.slice(0, 1).map(groupKey),
  );

  return (
    <ul className="overflow-hidden rounded-xl bg-subtle">
      {groups.map((group) => {
        const key = groupKey(group);
        const isOpen = openGroups.includes(key);
        return (
          <li
            key={key}
            className="border-line text-[13px] leading-normal [&:not(:last-child)]:border-b"
          >
            <button
              type="button"
              aria-expanded={isOpen}
              onClick={() =>
                setOpenGroups(
                  isOpen
                    ? openGroups.filter((item) => item !== key)
                    : [...openGroups, key],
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
                {groupLabel(group)}
              </span>
              <span className="text-xs text-fg-sub">{countText(group)}</span>
            </button>
            {isOpen && (
              <ul className="flex flex-col gap-2 px-4 pb-4">
                {group.items.map((item) => (
                  <li key={item.itemId}>
                    <label className="flex cursor-pointer items-center gap-3">
                      <input
                        type="checkbox"
                        checked={item.status === 'PENDING'}
                        disabled={isSaving}
                        onChange={() => onToggle(item)}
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
                        {item.task && `${item.task} `}
                        {item.before && item.after
                          ? `${item.before} → ${item.after}`
                          : (item.after ?? item.before)}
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
