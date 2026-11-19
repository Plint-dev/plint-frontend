import { Link } from 'react-router';
import type { KeyboardEvent, ReactNode } from 'react';

import PriorityText from '@/components/requirement/PriorityText';
import { cn } from '@/lib/cn';
import { FIELD_LABEL } from '@/types/code';

import type { RequirementListItem } from '@/features/requirement/types';

interface RequirementTableProps {
  requirements: RequirementListItem[];
  selectedId: number | null;
  onSelect: (id: number) => void;
  // 결과가 없을 때 표 머리 아래에 보여 줄 내용 (08e)
  empty?: ReactNode;
}

// 정렬은 칸마다 (cn이 text-left · text-center 충돌을 정리하지 않음)
const HEAD_CLASS = 'px-1.5 text-[13px] font-medium text-fg-sub';
const CELL_CLASS = 'px-1.5 text-[13px]';

// 08a 요구사항 표: ID · 요구사항 · 분야 · 우선순위 · 이슈
const RequirementTable = ({
  requirements,
  selectedId,
  onSelect,
  empty,
}: RequirementTableProps) => {
  const handleKeyDown = (
    event: KeyboardEvent<HTMLTableRowElement>,
    id: number,
  ) => {
    // 줄 안의 이슈 링크에서 누른 키는 링크가 처리하도록 둠
    if (event.target !== event.currentTarget) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onSelect(id);
  };

  return (
    <table className="w-full table-fixed border-collapse leading-normal">
      <colgroup>
        <col className="w-[66px]" />
        <col />
        <col className="w-[88px]" />
        <col className="w-36" />
        <col className="w-[54px]" />
      </colgroup>
      <thead>
        <tr className="h-10 border-b border-line">
          <th scope="col" className={cn(HEAD_CLASS, 'pl-4 text-left')}>
            ID
          </th>
          <th scope="col" className={cn(HEAD_CLASS, 'text-left')}>
            요구사항
          </th>
          <th scope="col" className={cn(HEAD_CLASS, 'text-center')}>
            분야
          </th>
          <th scope="col" className={cn(HEAD_CLASS, 'text-center')}>
            우선순위
          </th>
          <th scope="col" className={cn(HEAD_CLASS, 'pr-4 text-center')}>
            이슈
          </th>
        </tr>
      </thead>
      <tbody>
        {requirements.map((requirement) => {
          const { requirementId: id, deleted: isDeleted } = requirement;
          const isExcluded = requirement.priority === 'EXCLUDED';
          const isSelected = id === selectedId;

          return (
            <tr
              key={id}
              tabIndex={0}
              aria-selected={isSelected}
              onClick={() => onSelect(id)}
              onKeyDown={(event) => handleKeyDown(event, id)}
              className={cn(
                'h-12 cursor-pointer border-b border-line last:border-b-0 hover:bg-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary',
                isSelected && 'bg-subtle',
                // 이번엔 제외는 줄 전체를 흐리게, 삭제된 요구사항은 취소선
                isExcluded && 'opacity-45',
                isDeleted && 'text-fg-muted line-through',
              )}
            >
              <td className={cn(CELL_CLASS, 'pl-4')}>{requirement.label}</td>
              <td className={cn(CELL_CLASS, 'truncate')}>{requirement.text}</td>
              <td className={cn(CELL_CLASS, 'truncate text-center')}>
                {/* 표에는 첫 분야만, 전체는 상세 패널에서 */}
                {requirement.fields[0]
                  ? FIELD_LABEL[requirement.fields[0]]
                  : '-'}
              </td>
              <td className={cn(CELL_CLASS, 'text-center')}>
                <PriorityText
                  priority={requirement.priority}
                  isConfirmed={requirement.priorityConfirmed}
                />
              </td>
              <td className={cn(CELL_CLASS, 'pr-4 text-center')}>
                {requirement.issueCount > 0 ? (
                  // 이슈 목록에서 이 요구사항의 이슈만 보여 줌
                  <Link
                    to={`/issues?q=${requirement.label}`}
                    onClick={(event) => event.stopPropagation()}
                    className="font-semibold text-conflict hover:underline"
                  >
                    {requirement.issueCount}
                  </Link>
                ) : (
                  0
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
      {empty && (
        <tbody>
          <tr>
            <td colSpan={5}>{empty}</td>
          </tr>
        </tbody>
      )}
    </table>
  );
};

export default RequirementTable;
