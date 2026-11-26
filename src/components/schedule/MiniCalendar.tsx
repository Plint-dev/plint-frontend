import {
  WEEKDAYS,
  addMonths,
  endOfMonth,
  formatMonth,
  weeksBetween,
} from '@/components/schedule/scheduleDate';
import { cn } from '@/lib/cn';

interface MiniCalendarProps {
  // 보고 있는 달의 1일
  month: string;
  onMonthChange: (month: string) => void;
  // 하루만 고를 때는 start만
  start?: string | null;
  end?: string | null;
  // 이 날보다 앞선 날은 고를 수 없음 (흐리게)
  min?: string;
  onSelect: (day: string) => void;
}

// 기간 설정 · 날짜 고르기에 쓰는 작은 달력. start ~ end 사이는 연한 파랑으로 이어 보임
const MiniCalendar = ({
  month,
  onMonthChange,
  start,
  end,
  min,
  onSelect,
}: MiniCalendarProps) => {
  const weeks = weeksBetween(month, endOfMonth(month));
  const isInMonth = (day: string) => day.slice(0, 7) === month.slice(0, 7);

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between px-1 pb-1">
        <button
          type="button"
          aria-label="이전 달"
          onClick={() => onMonthChange(addMonths(month, -1))}
          className="flex size-6 cursor-pointer items-center justify-center rounded text-fg-sub hover:bg-subtle"
        >
          ‹
        </button>
        <span className="text-xs leading-normal font-semibold">
          {formatMonth(month)}
        </span>
        <button
          type="button"
          aria-label="다음 달"
          onClick={() => onMonthChange(addMonths(month, 1))}
          className="flex size-6 cursor-pointer items-center justify-center rounded text-fg-sub hover:bg-subtle"
        >
          ›
        </button>
      </div>
      <div className="grid grid-cols-7 text-center text-[11px] leading-6 text-fg-muted">
        {WEEKDAYS.map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>
      {weeks.map((week) => (
        <div key={week[0]} className="grid grid-cols-7">
          {week.map((day) => {
            if (!isInMonth(day)) return <span key={day} className="h-[29px]" />;
            const isEdge = day === start || day === end;
            const isDisabled = Boolean(min && day < min);
            const isInRange = Boolean(start && end && day > start && day < end);
            return (
              <span
                key={day}
                className={cn(
                  'flex h-[29px] items-center justify-center',
                  (isInRange || (isEdge && start && end && start !== end)) &&
                    'bg-primary-soft',
                  start && end && day === start && 'rounded-l-full',
                  start && end && day === end && 'rounded-r-full',
                )}
              >
                <button
                  type="button"
                  aria-pressed={isEdge}
                  aria-label={`${Number(day.slice(5, 7))}월 ${Number(day.slice(8))}일`}
                  disabled={isDisabled}
                  onClick={() => onSelect(day)}
                  className={cn(
                    'flex size-[22px] items-center justify-center rounded-full text-[11px] leading-normal',
                    isEdge
                      ? 'bg-dark font-semibold text-white'
                      : isDisabled
                        ? 'cursor-not-allowed text-fg-disabled'
                        : 'cursor-pointer hover:bg-secondary',
                  )}
                >
                  {Number(day.slice(8))}
                </button>
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
};

export default MiniCalendar;
