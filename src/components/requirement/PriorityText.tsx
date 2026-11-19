import {
  NO_PRIORITY_LABEL,
  PRIORITY_LABEL,
} from '@/components/requirement/requirementLabels';

import type { RequirementPriority } from '@/features/requirement/types';

interface PriorityTextProps {
  priority: RequirementPriority | null;
  isConfirmed: boolean;
}

// 우선순위 + 아직 사람이 고르지 않은 값(AI가 정한 값)이면 작은 회색 '확인 전'
const PriorityText = ({ priority, isConfirmed }: PriorityTextProps) => (
  <span className="inline-flex items-center gap-1.5">
    {priority ? PRIORITY_LABEL[priority] : NO_PRIORITY_LABEL}
    {!isConfirmed && (
      <span
        title="AI가 정한 우선순위예요. 아직 확인 전이에요"
        className="rounded bg-secondary px-1.5 py-px text-[11px] font-medium whitespace-nowrap text-fg-sub"
      >
        확인 전
      </span>
    )}
  </span>
);

export default PriorityText;
