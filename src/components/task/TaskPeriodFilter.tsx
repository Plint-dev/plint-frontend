import { useState } from 'react';

import { PeriodForm } from '@/components/schedule/PeriodPopover';
import { startOfMonth } from '@/components/schedule/scheduleDate';
import {
  TASK_PERIOD_LABEL,
  taskPeriodLabel,
} from '@/components/task/taskPeriod';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Popover from '@/components/ui/Popover';
import { filterChipClass } from '@/components/ui/filterChip';
import { cn } from '@/lib/cn';

import type {
  TaskPeriodFilter as TaskPeriodValue,
  TaskPeriodKind,
} from '@/components/task/taskPeriod';

interface TaskPeriodFilterProps {
  value: TaskPeriodValue;
  today: string;
  onChange: (value: TaskPeriodValue) => void;
}

const PRESETS: Exclude<TaskPeriodKind, 'CUSTOM'>[] = [
  'ALL',
  'THIS_WEEK',
  'NEXT_WEEK',
  'THIS_MONTH',
  'OVERDUE',
  'NO_PERIOD',
];

const ITEM_CLASS =
  'flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-[13px] leading-normal hover:bg-subtle focus-visible:outline-2 focus-visible:outline-primary';

// 태스크 '기간: 전체 ▼'. 하나만 고름, 직접 지정은 일정 화면 기간 설정과 같은 달력 (기간 제한 없음)
const TaskPeriodFilter = ({
  value,
  today,
  onChange,
}: TaskPeriodFilterProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isCustom, setIsCustom] = useState(false);
  const close = () => {
    setIsOpen(false);
    setIsCustom(false);
  };
  const pick = (next: TaskPeriodValue) => {
    onChange(next);
    close();
  };
  const label = taskPeriodLabel(value);

  return (
    <Popover
      isOpen={isOpen}
      onClose={close}
      panelClassName={cn('left-0', isCustom ? 'w-[300px] p-4' : 'w-44 p-1.5')}
      trigger={
        <button
          type="button"
          aria-expanded={isOpen}
          aria-label={`기간, 현재 ${label}`}
          onClick={() => (isOpen ? close() : setIsOpen(true))}
          className={filterChipClass(value.kind !== 'ALL')}
        >
          기간: {label}
          <ArrowDownIcon size={12} />
        </button>
      }
    >
      {isCustom ? (
        <PeriodForm
          period={value.kind === 'CUSTOM' ? value : null}
          baseMonth={startOfMonth(today)}
          maxDays={null}
          onCancel={() => setIsCustom(false)}
          onApply={({ start, end }) => pick({ kind: 'CUSTOM', start, end })}
        />
      ) : (
        <>
          {PRESETS.map((kind) => (
            <button
              key={kind}
              type="button"
              aria-pressed={value.kind === kind}
              onClick={() => pick({ kind })}
              className={cn(ITEM_CLASS, value.kind === kind && 'font-medium')}
            >
              {TASK_PERIOD_LABEL[kind]}
              {value.kind === kind && (
                <span aria-hidden="true" className="ml-auto pl-4">
                  ✓
                </span>
              )}
            </button>
          ))}
          <hr className="my-1.5 border-line" />
          <button
            type="button"
            aria-pressed={value.kind === 'CUSTOM'}
            onClick={() => setIsCustom(true)}
            className={cn(ITEM_CLASS, value.kind === 'CUSTOM' && 'font-medium')}
          >
            {TASK_PERIOD_LABEL.CUSTOM}
            <span aria-hidden="true" className="ml-auto pl-4 text-fg-sub">
              {value.kind === 'CUSTOM' ? '✓' : '›'}
            </span>
          </button>
        </>
      )}
    </Popover>
  );
};

export default TaskPeriodFilter;
