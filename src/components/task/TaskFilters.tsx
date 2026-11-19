import { useCallback, useState } from 'react';

import {
  TASK_ROLES,
  TASK_STATUS,
  TASK_STATUSES,
} from '@/components/task/taskLabels';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Popover from '@/components/ui/Popover';
import { filterChipClass } from '@/components/ui/filterChip';
import { cn } from '@/lib/cn';
import { JOB_LABEL } from '@/types/code';

import type { TaskFilterValues } from '@/components/task/taskLabels';
import type { TaskStatus } from '@/features/task/types';
import type { Job } from '@/types/code';
import type { ReactNode } from 'react';

interface TaskFiltersProps {
  values: TaskFilterValues;
  counts: {
    roles: Record<Job, number>;
    statuses: Record<TaskStatus, number>;
    blocked: number;
  };
  onChange: (values: TaskFilterValues) => void;
}

const OPTION_CLASS =
  'flex h-9 cursor-pointer items-center gap-2.5 rounded-md px-2 text-[13px] leading-normal hover:bg-subtle';

// 목록 안에서는 글자는 검정, 점만 상태 색
const DOT_CLASS: Record<string, string> = {
  gray: 'bg-dot-gray',
  blue: 'bg-primary',
  green: 'bg-success',
};

const DotLabel = ({ dotClass, label }: { dotClass: string; label: string }) => (
  <span className="flex items-center gap-2">
    <span
      aria-hidden="true"
      className={cn('size-1.5 rounded-full', dotClass)}
    />
    {label}
  </span>
);

const toggle = <T,>(list: T[], value: T) =>
  list.includes(value)
    ? list.filter((item) => item !== value)
    : [...list, value];

// 칩 문구: 다 골랐으면 전체, 아니면 고른 이름
const summary = (labels: string[], total: number) =>
  labels.length === total ? '전체' : labels.join(', ') || '없음';

interface FilterPopoverProps {
  label: string;
  // 전체가 아닌 값으로 거르는 중
  isActive: boolean;
  title: string;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onReset: () => void;
  children: ReactNode;
}

const FilterPopover = ({
  label,
  isActive,
  title,
  isOpen,
  onToggle,
  onClose,
  onReset,
  children,
}: FilterPopoverProps) => (
  <Popover
    isOpen={isOpen}
    onClose={onClose}
    panelClassName="left-0 w-[240px] p-2"
    trigger={
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggle}
        className={filterChipClass(isActive)}
      >
        {label}
        <ArrowDownIcon size={12} />
      </button>
    }
  >
    <p className="px-2 pt-1 pb-1.5 text-xs leading-normal text-fg-sub">
      {title}
    </p>
    {children}
    <hr className="my-1.5 border-line" />
    <button
      type="button"
      onClick={onReset}
      className="cursor-pointer self-start px-2 py-1 text-xs leading-normal font-medium text-primary"
    >
      초기화
    </button>
  </Popover>
);

// 10d 역할 필터 · 10e 상태 필터 (여러 개 고르기)
const TaskFilters = ({ values, counts, onChange }: TaskFiltersProps) => {
  const [openTarget, setOpenTarget] = useState<'role' | 'status' | null>(null);
  const close = useCallback(() => setOpenTarget(null), []);

  const renderOption = (
    key: string,
    isChecked: boolean,
    onCheck: () => void,
    label: ReactNode,
    count: number,
  ) => (
    <label key={key} className={OPTION_CLASS}>
      <input
        type="checkbox"
        checked={isChecked}
        onChange={onCheck}
        className="size-4 shrink-0 cursor-pointer accent-primary"
      />
      <span className="flex-1 font-medium">{label}</span>
      <span className="text-xs text-fg-sub">{count}</span>
    </label>
  );

  const statusLabel = values.isBlockedOnly
    ? '막힘만'
    : summary(
        values.statuses.map((status) => TASK_STATUS[status].label),
        TASK_STATUSES.length,
      );

  return (
    <>
      <FilterPopover
        isActive={values.roles.length !== TASK_ROLES.length}
        label={`역할: ${summary(
          values.roles.map((role) => JOB_LABEL[role]),
          TASK_ROLES.length,
        )}`}
        title="역할"
        isOpen={openTarget === 'role'}
        onToggle={() => setOpenTarget(openTarget === 'role' ? null : 'role')}
        onClose={close}
        onReset={() => onChange({ ...values, roles: TASK_ROLES })}
      >
        {TASK_ROLES.map((role) =>
          renderOption(
            role,
            values.roles.includes(role),
            () => onChange({ ...values, roles: toggle(values.roles, role) }),
            JOB_LABEL[role],
            counts.roles[role],
          ),
        )}
      </FilterPopover>

      <FilterPopover
        isActive={
          values.isBlockedOnly ||
          values.statuses.length !== TASK_STATUSES.length
        }
        label={`상태: ${statusLabel}`}
        title="상태"
        isOpen={openTarget === 'status'}
        onToggle={() =>
          setOpenTarget(openTarget === 'status' ? null : 'status')
        }
        onClose={close}
        onReset={() =>
          onChange({
            ...values,
            statuses: TASK_STATUSES,
            isBlockedOnly: false,
          })
        }
      >
        {TASK_STATUSES.map((status) =>
          renderOption(
            status,
            values.statuses.includes(status),
            () =>
              onChange({
                ...values,
                statuses: toggle(values.statuses, status),
              }),
            <DotLabel
              dotClass={DOT_CLASS[TASK_STATUS[status].color]}
              label={TASK_STATUS[status].label}
            />,
            counts.statuses[status],
          ),
        )}
        <hr className="my-1.5 border-line" />
        {renderOption(
          'blocked',
          values.isBlockedOnly,
          () => onChange({ ...values, isBlockedOnly: !values.isBlockedOnly }),
          <DotLabel dotClass="bg-conflict" label="막힘인 태스크만" />,
          counts.blocked,
        )}
      </FilterPopover>
    </>
  );
};

export default TaskFilters;
