import { SCHEDULE_KIND } from '@/components/schedule/scheduleLabels';
import { cn } from '@/lib/cn';

import type { ScheduleKind } from '@/features/schedule/types';

// 표시 필터 · 표시 방식에서 일정 종류를 보여 주는 작은 견본
const ScheduleKindSwatch = ({ kind }: { kind: ScheduleKind }) => {
  const style = SCHEDULE_KIND[kind];
  return (
    <span
      aria-hidden="true"
      className={cn(
        'flex h-3 w-4 shrink-0 items-center justify-center rounded-[3px] text-[8px] leading-none',
        style.swatchClassName,
      )}
    >
      {style.icon}
    </span>
  );
};

export default ScheduleKindSwatch;
