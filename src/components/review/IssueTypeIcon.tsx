import { cn } from '@/lib/cn';

import type { ConflictType } from '@/mocks/review';

// 8가지 충돌 유형을 화면에선 세 묶음 아이콘으로 보여줌 (04a 보는 법 기준)
type IssueGroup = 'conflict' | 'violation' | 'quality';

const GROUP: Record<ConflictType, IssueGroup> = {
  CONTRADICTION: 'conflict',
  NUMBER_MISMATCH: 'conflict',
  PRIORITY_CONFLICT: 'conflict',
  TEAM_RULE: 'violation',
  LEGAL: 'violation',
  AMBIGUOUS: 'quality',
  MISSING: 'quality',
  INFEASIBLE: 'quality',
};

const GROUP_STYLE: Record<IssueGroup, { mark: string; className: string }> = {
  conflict: { mark: '↔', className: 'bg-conflict-soft text-conflict' },
  violation: { mark: '!', className: 'bg-danger-soft text-danger' },
  quality: { mark: '?', className: 'bg-warning-soft text-warning' },
};

interface IssueTypeIconProps {
  type: ConflictType;
  className?: string;
}

const IssueTypeIcon = ({ type, className }: IssueTypeIconProps) => {
  const style = GROUP_STYLE[GROUP[type]];

  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex size-5 shrink-0 items-center justify-center rounded-[5px] text-xs font-semibold',
        style.className,
        className,
      )}
    >
      {style.mark}
    </span>
  );
};

export default IssueTypeIcon;
