import {
  NO_PRIORITY_LABEL,
  PRIORITY_LABEL,
} from '@/components/requirement/requirementLabels';
import { cn } from '@/lib/cn';

import type { RequirementPriority } from '@/features/requirement/types';

// 필수 파랑 · 권장 노랑 · 선택 회색 점 (글씨 색은 그대로, 빨강은 이슈 수와 헷갈려서 쓰지 않음). 이번엔 제외는 점 없이 회색 글씨
const DOT_CLASS: Record<Exclude<RequirementPriority, 'EXCLUDED'>, string> = {
  MUST: 'bg-primary',
  SHOULD: 'bg-priority-should',
  COULD: 'bg-dot-gray',
};

// 점 + 우선순위 이름 (표 · 상세 패널 · 고르기 목록 공통)
export const PriorityLabel = ({
  priority,
}: {
  priority: RequirementPriority | null;
}) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5',
      (priority === 'EXCLUDED' || priority === null) && 'text-fg-sub',
    )}
  >
    {priority && priority !== 'EXCLUDED' && (
      <span
        aria-hidden="true"
        className={cn('size-1.5 shrink-0 rounded-full', DOT_CLASS[priority])}
      />
    )}
    {priority ? PRIORITY_LABEL[priority] : NO_PRIORITY_LABEL}
  </span>
);

// 아직 사람이 고르지 않은 값(AI가 정한 값) 표시. 작은 회색 라벨 (상세 패널에서만, 고르기 버튼 밖 오른쪽)
export const UnconfirmedText = () => (
  <span
    title="AI가 정한 우선순위예요. 아직 확인 전이에요"
    className="rounded bg-secondary px-1.5 py-px text-[11px] font-medium whitespace-nowrap text-fg-sub"
  >
    확인 전
  </span>
);
