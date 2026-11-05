import { useState } from 'react';

import MiniCalendar from '@/components/schedule/MiniCalendar';
import {
  diffDays,
  formatDot,
  formatShort,
  parseDateInput,
  startOfMonth,
} from '@/components/schedule/scheduleDate';
import { MAX_PERIOD_DAYS } from '@/components/schedule/scheduleLabels';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Popover from '@/components/ui/Popover';
import { cn } from '@/lib/cn';

export interface SchedulePeriod {
  start: string;
  end: string;
}

interface PeriodPopoverProps {
  period: SchedulePeriod | null;
  // 기간이 없을 때 달력이 처음 보여 줄 달
  baseMonth: string;
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  onApply: (period: SchedulePeriod) => void;
}

export const CHIP_CLASS =
  'flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-secondary px-3 text-[13px] leading-normal text-fg-sub aria-expanded:bg-surface aria-expanded:text-fg aria-expanded:outline-[1.5px] aria-expanded:outline-fg';

interface PeriodFormProps {
  period: SchedulePeriod | null;
  baseMonth: string;
  onCancel: () => void;
  onApply: (period: SchedulePeriod) => void;
}

// 열 때마다 새로 그려서 적용하지 않은 값은 버려짐
const PeriodForm = ({
  period,
  baseMonth,
  onCancel,
  onApply,
}: PeriodFormProps) => {
  const [startInput, setStartInput] = useState(
    period ? formatDot(period.start) : '',
  );
  const [endInput, setEndInput] = useState(period ? formatDot(period.end) : '');
  const [month, setMonth] = useState(startOfMonth(period?.start ?? baseMonth));
  const [error, setError] = useState<string>();

  const start = parseDateInput(startInput);
  const end = parseDateInput(endInput);

  // 처음 누르면 시작일, 다음에 누르면 종료일 (시작일보다 앞이면 시작일을 바꿈)
  const handleSelect = (day: string) => {
    setError(undefined);
    if (!start || end || day < start) {
      setStartInput(formatDot(day));
      setEndInput('');
      return;
    }
    setEndInput(formatDot(day));
  };

  const handleApply = () => {
    if (!start || !end) {
      setError('올바른 날짜 형식을 입력해 주세요. (예: 2026.10.11)');
      return;
    }
    if (start > end) {
      setError('시작일은 종료일보다 이전이어야 합니다.');
      return;
    }
    if (diffDays(start, end) > MAX_PERIOD_DAYS) {
      setError('기간은 최대 6개월까지만 설정할 수 있습니다.');
      return;
    }
    onApply({ start, end });
  };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        handleApply();
      }}
      className="flex flex-col gap-3"
    >
      <p className="text-[13px] leading-normal font-semibold">기간 설정</p>
      <div className="flex items-end gap-2">
        <Input
          variant="dialog"
          label="시작일"
          value={startInput}
          placeholder="2026. 10. 11"
          aria-invalid={Boolean(error) || undefined}
          onChange={(event) => {
            setStartInput(event.target.value);
            setError(undefined);
          }}
        />
        <span aria-hidden="true" className="pb-2.5 text-fg-muted">
          –
        </span>
        <Input
          variant="dialog"
          label="종료일"
          value={endInput}
          placeholder="2026. 10. 31"
          aria-invalid={Boolean(error) || undefined}
          onChange={(event) => {
            setEndInput(event.target.value);
            setError(undefined);
          }}
        />
      </div>
      <MiniCalendar
        month={month}
        onMonthChange={setMonth}
        start={start}
        end={end}
        onSelect={handleSelect}
      />
      <p
        role={error ? 'alert' : undefined}
        className={cn(
          'text-[11px] leading-normal',
          error ? 'text-danger' : 'text-fg-muted',
        )}
      >
        {error ?? '최대 6개월까지 볼 수 있어요'}
      </p>
      <div className="flex justify-end gap-2">
        <Button variant="secondary" size="md" onClick={onCancel}>
          취소
        </Button>
        <Button
          type="submit"
          size="md"
          disabled={!startInput.trim() || !endInput.trim()}
        >
          적용
        </Button>
      </div>
    </form>
  );
};

// 12b 기간 설정
const PeriodPopover = ({
  period,
  baseMonth,
  isOpen,
  onToggle,
  onClose,
  onApply,
}: PeriodPopoverProps) => (
  <Popover
    isOpen={isOpen}
    onClose={onClose}
    panelClassName="left-0 w-[300px] p-4"
    trigger={
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggle}
        className={cn(CHIP_CLASS, period && 'font-medium text-fg')}
      >
        {period
          ? `${formatShort(period.start)} ~ ${formatShort(period.end)}`
          : '기간 설정'}
        <ArrowDownIcon size={12} />
      </button>
    }
  >
    <PeriodForm
      period={period}
      baseMonth={baseMonth}
      onCancel={onClose}
      onApply={onApply}
    />
  </Popover>
);

export default PeriodPopover;
