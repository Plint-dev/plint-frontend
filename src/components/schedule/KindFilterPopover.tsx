import ScheduleKindSwatch from '@/components/schedule/ScheduleKindSwatch';
import {
  SCHEDULE_GROUP_LABEL,
  SCHEDULE_KIND,
  SCHEDULE_KINDS,
} from '@/components/schedule/scheduleLabels';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Popover from '@/components/ui/Popover';
import { filterChipClass } from '@/components/ui/filterChip';

import type { ScheduleKind } from '@/features/schedule/types';

interface KindFilterPopoverProps {
  kinds: ScheduleKind[];
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onChange: (kinds: ScheduleKind[]) => void;
}

const GROUPS = ['PLAN', 'TEAM'] as const;

const summary = (kinds: ScheduleKind[]) =>
  kinds.length === SCHEDULE_KINDS.length
    ? '전체'
    : kinds.map((kind) => SCHEDULE_KIND[kind].label).join(', ') || '없음';

// 12c 표시 필터 (여러 개 고르기)
const KindFilterPopover = ({
  kinds,
  isOpen,
  onToggle,
  onClose,
  onChange,
}: KindFilterPopoverProps) => (
  <Popover
    isOpen={isOpen}
    onClose={onClose}
    panelClassName="left-0 w-[240px] p-2"
    trigger={
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggle}
        className={filterChipClass(kinds.length !== SCHEDULE_KINDS.length)}
      >
        <span className="max-w-[220px] truncate">표시: {summary(kinds)}</span>
        <ArrowDownIcon size={12} />
      </button>
    }
  >
    {GROUPS.map((group, index) => (
      <div key={group} className="flex flex-col">
        {index > 0 && <hr className="my-1.5 border-line" />}
        <p className="px-2 pt-1 pb-1.5 text-xs leading-normal text-fg-sub">
          {SCHEDULE_GROUP_LABEL[group]}
        </p>
        {SCHEDULE_KINDS.filter(
          (kind) => SCHEDULE_KIND[kind].group === group,
        ).map((kind) => (
          <label
            key={kind}
            className="flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2 text-[13px] leading-normal hover:bg-subtle"
          >
            <input
              type="checkbox"
              checked={kinds.includes(kind)}
              onChange={() =>
                onChange(
                  kinds.includes(kind)
                    ? kinds.filter((item) => item !== kind)
                    : SCHEDULE_KINDS.filter(
                        (item) => item === kind || kinds.includes(item),
                      ),
                )
              }
              className="size-4 shrink-0 cursor-pointer accent-dark"
            />
            <ScheduleKindSwatch kind={kind} />
            {SCHEDULE_KIND[kind].label}
          </label>
        ))}
      </div>
    ))}
  </Popover>
);

export default KindFilterPopover;
