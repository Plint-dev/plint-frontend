import { useState } from 'react';
import { Link } from 'react-router';

import StatusDot from '@/components/ui/StatusDot';
import { cn } from '@/lib/cn';

import type { ChangeKind, RequirementChange } from '@/mocks/compare';

interface ChangeRowProps {
  change: RequirementChange;
  // 원문에서 이 요구사항을 볼 버전 (삭제된 건 앞 버전)
  sourceVersionId: string;
}

const KIND_BADGE: Record<
  ChangeKind,
  { color: 'yellow' | 'green' | 'gray'; label: string }
> = {
  CHANGED: { color: 'yellow', label: '변경' },
  ADDED: { color: 'green', label: '추가' },
  DELETED: { color: 'gray', label: '삭제' },
};

// 바뀐 전 · 후를 합쳐 이보다 길면 위아래로 나눠 두 줄까지만 보여 줌 (05c)
const LONG_TEXT_LENGTH = 90;

const LINK_CLASS = 'cursor-pointer text-[13px] font-medium text-primary';

// 05a 바뀐 요구사항 한 줄: 종류 · R-번호 · 바뀐 문장
const ChangeRow = ({ change, sourceVersionId }: ChangeRowProps) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const badge = KIND_BADGE[change.kind];
  const before = change.before ?? '';
  const after = change.after ?? '';
  const isLong =
    change.kind === 'CHANGED' &&
    before.length + after.length > LONG_TEXT_LENGTH;
  const issueLink = change.issueLabel && (
    <Link to={`/issues?q=${change.issueLabel}`} className={LINK_CLASS}>
      결정 {change.issueLabel}
    </Link>
  );

  return (
    <li className="flex items-start gap-3.5 border-t border-line px-4 py-3 leading-normal first:border-t-0">
      <StatusDot
        color={badge.color}
        label={badge.label}
        className="mt-0.5 w-14 shrink-0"
      />
      <p className="mt-0.5 w-[118px] shrink-0 text-xs text-fg-sub">
        {/* TODO: 원문 검토에서 그 요구사항 위치로 스크롤 */}
        <Link
          to="/documents/review"
          state={{ versionId: sourceVersionId, requirement: change.label }}
          className="font-mono hover:text-primary hover:underline"
        >
          {change.label}
        </Link>
        {' · '}
        {change.section}
      </p>

      {isLong ? (
        <div className="flex min-w-0 flex-1 flex-col gap-2 text-[13px]">
          <p
            className={cn(
              'text-fg-muted line-through',
              !isExpanded && 'line-clamp-2',
            )}
          >
            {before}
          </p>
          <p className={cn('text-success', !isExpanded && 'line-clamp-2')}>
            → {after}
          </p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              aria-expanded={isExpanded}
              onClick={() => setIsExpanded((prev) => !prev)}
              className={LINK_CLASS}
            >
              {isExpanded ? '접기' : '전체 보기'}
            </button>
            {issueLink}
          </div>
        </div>
      ) : (
        <p className="min-w-0 flex-1 text-[13px]">
          {before && (
            <span className="text-fg-muted line-through">{before}</span>
          )}
          {change.kind === 'CHANGED' && (
            <span aria-hidden="true" className="mx-2">
              →
            </span>
          )}
          {after && <span className="text-success">{after}</span>}
          {issueLink && <span className="ml-2.5">{issueLink}</span>}
        </p>
      )}
    </li>
  );
};

export default ChangeRow;
