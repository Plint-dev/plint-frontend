import { useState } from 'react';

import { PeriodForm } from '@/components/schedule/PeriodPopover';
import { startOfMonth } from '@/components/schedule/scheduleDate';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Popover from '@/components/ui/Popover';
import { filterChipClass } from '@/components/ui/filterChip';
import { cn } from '@/lib/cn';
import { addDaysFromToday, formatMonthDay, todayInSeoul } from '@/lib/date';

interface AdminPeriodFilterProps {
  // 서울 날짜 (YYYY-MM-DD), 빈 값이면 제한 없음
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
}

// 오늘까지 며칠 (오늘 = 1일)
const PRESETS = [
  { label: '오늘', days: 1 },
  { label: '7일', days: 7 },
  { label: '30일', days: 30 },
];

const ITEM_CLASS =
  'flex w-full cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-left text-[13px] leading-normal hover:bg-subtle focus-visible:outline-2 focus-visible:outline-primary';

const Check = () => (
  <span aria-hidden="true" className="ml-auto pl-4">
    ✓
  </span>
);

// 운영 콘솔 '기간 ▼' (고르면 '7일' · '11/02 ~ 12/01'처럼 값만, 종류 · 상태 칩과 같은 방식). 직접 선택은 일정 화면과 같은 달력
const AdminPeriodFilter = ({ from, to, onChange }: AdminPeriodFilterProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isCustom, setIsCustom] = useState(false);
  const today = todayInSeoul();
  const close = () => {
    setIsOpen(false);
    setIsCustom(false);
  };
  const pick = (nextFrom: string, nextTo: string) => {
    onChange(nextFrom, nextTo);
    close();
  };

  const isAll = !from && !to;
  const preset = PRESETS.find(
    (item) => to === today && from === addDaysFromToday(1 - item.days),
  );
  const label = isAll
    ? '전체'
    : (preset?.label ??
      `${from ? formatMonthDay(from) : '처음'} ~ ${to ? formatMonthDay(to) : '오늘'}`);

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
          className={filterChipClass(!isAll)}
        >
          {isAll ? '기간' : label}
          <ArrowDownIcon size={12} />
        </button>
      }
    >
      {isCustom ? (
        <PeriodForm
          period={from && to ? { start: from, end: to } : null}
          baseMonth={startOfMonth(to || today)}
          maxDays={null}
          onCancel={() => setIsCustom(false)}
          onApply={({ start, end }) => pick(start, end)}
        />
      ) : (
        <>
          <button
            type="button"
            aria-pressed={isAll}
            onClick={() => pick('', '')}
            className={cn(ITEM_CLASS, isAll && 'font-medium')}
          >
            전체
            {isAll && <Check />}
          </button>
          {PRESETS.map((item) => (
            <button
              key={item.label}
              type="button"
              aria-pressed={preset === item}
              onClick={() => pick(addDaysFromToday(1 - item.days), today)}
              className={cn(ITEM_CLASS, preset === item && 'font-medium')}
            >
              {item.label}
              {preset === item && <Check />}
            </button>
          ))}
          <hr className="my-1.5 border-line" />
          <button
            type="button"
            aria-pressed={!isAll && !preset}
            onClick={() => setIsCustom(true)}
            className={cn(ITEM_CLASS, !isAll && !preset && 'font-medium')}
          >
            직접 선택
            <span aria-hidden="true" className="ml-auto pl-4 text-fg-sub">
              {!isAll && !preset ? '✓' : '›'}
            </span>
          </button>
        </>
      )}
    </Popover>
  );
};

export default AdminPeriodFilter;
