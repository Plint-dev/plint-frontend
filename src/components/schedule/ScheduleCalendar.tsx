import { useState } from 'react';
import { Link } from 'react-router';

import {
  WEEKDAYS,
  formatWithWeekday,
  weekday,
} from '@/components/schedule/scheduleDate';
import Popover from '@/components/ui/Popover';
import { cn } from '@/lib/cn';

import type { ReactNode } from 'react';

export interface CalendarItem {
  key: string;
  start: string;
  end: string;
  label: ReactNode;
  // 스크린 리더 · 마우스 올렸을 때 보이는 전체 이름
  title: string;
  className: string;
  link?: string;
  // 누르면 열 것 (내가 만든 일정 고치기)
  onClick?: () => void;
}

interface ScheduleCalendarProps {
  weeks: string[][];
  today: string;
  // 이 범위 밖 날짜는 연하게 (지난달 · 다음 달 · 기간 밖)
  rangeStart: string;
  rangeEnd: string;
  items: CalendarItem[];
}

// 한 칸에 보이는 일정 줄 수. 넘치면 +N개 더
const MAX_LANES = 3;

interface PlacedItem extends CalendarItem {
  lane: number;
  from: number;
  to: number;
}

// 한 주에 걸친 일정을 줄(lane)에 배치. 긴 일정부터 위 줄을 차지함
const placeWeek = (week: string[], items: CalendarItem[]) => {
  const first = week[0];
  const last = week[6];
  const inWeek = items
    .filter((item) => item.start <= last && item.end >= first)
    .map((item) => ({
      ...item,
      from: item.start < first ? 0 : weekday(item.start),
      to: item.end > last ? 6 : weekday(item.end),
    }))
    .sort((a, b) => a.from - b.from || b.to - b.from - (a.to - a.from));

  const lanes: number[][] = [];
  const placed: PlacedItem[] = inWeek.map((item) => {
    let lane = lanes.findIndex((used) =>
      used.every((day) => day < item.from || day > item.to),
    );
    if (lane === -1) lane = lanes.push([]) - 1;
    for (let day = item.from; day <= item.to; day += 1) lanes[lane].push(day);
    return { ...item, lane };
  });
  return placed;
};

const ItemBox = ({ item }: { item: CalendarItem }) => {
  const className = cn(
    'flex h-5 min-w-0 items-center truncate rounded-[3px] px-1.5 text-[11px] leading-normal font-medium',
    item.className,
  );
  if (item.onClick) {
    return (
      <button
        type="button"
        title={item.title}
        onClick={item.onClick}
        className={cn(
          className,
          'cursor-pointer text-left hover:brightness-95',
        )}
      >
        <span className="truncate">{item.label}</span>
      </button>
    );
  }
  return item.link ? (
    <Link
      to={item.link}
      title={item.title}
      className={cn(className, 'hover:brightness-95')}
    >
      <span className="truncate">{item.label}</span>
    </Link>
  ) : (
    <span title={item.title} className={className}>
      <span className="truncate">{item.label}</span>
    </span>
  );
};

// 12a 월 단위 캘린더
const ScheduleCalendar = ({
  weeks,
  today,
  rangeStart,
  rangeEnd,
  items,
}: ScheduleCalendarProps) => {
  const [openDay, setOpenDay] = useState<string | null>(null);

  return (
    <div className="flex flex-col">
      <div aria-hidden="true" className="grid grid-cols-7 border-b border-line">
        {WEEKDAYS.map((name) => (
          <span
            key={name}
            className="px-2 pb-2 text-xs leading-normal text-fg-sub"
          >
            {name}
          </span>
        ))}
      </div>

      {weeks.map((week) => {
        const placed = placeWeek(week, items);
        const hiddenCount = week.map(
          (_, column) =>
            placed.filter(
              (item) =>
                item.lane >= MAX_LANES &&
                item.from <= column &&
                item.to >= column,
            ).length,
        );

        return (
          <div
            key={week[0]}
            className="grid min-h-[128px] grid-cols-7 grid-rows-[36px_repeat(4,auto)_1fr] gap-y-[3px] border-b border-line pb-2 last:border-b-0"
          >
            {week.map((day, column) => {
              const isToday = day === today;
              const isOutside = day < rangeStart || day > rangeEnd;
              return (
                <div
                  key={day}
                  style={{ gridColumn: column + 1, gridRow: '1 / -1' }}
                  className={cn(
                    'border-l border-line pt-3 pl-2 first:border-l-0',
                    isToday && 'bg-surface',
                  )}
                >
                  {/* 날짜 숫자만으로는 몇 월인지 몰라서 읽기 프로그램에는 전체 날짜를 읽어 줌 */}
                  <span className="sr-only">
                    {formatWithWeekday(day)}
                    {isToday && ' 오늘'}
                  </span>
                  {isToday ? (
                    <span
                      aria-hidden="true"
                      className="flex items-center gap-1.5 text-xs leading-normal font-semibold"
                    >
                      <span className="flex size-6 items-center justify-center rounded-full bg-dark text-white">
                        {Number(day.slice(8))}
                      </span>
                      오늘
                    </span>
                  ) : (
                    <span
                      aria-hidden="true"
                      className={cn(
                        'text-xs leading-normal',
                        isOutside ? 'text-fg-faint' : 'text-fg-sub',
                      )}
                    >
                      {Number(day.slice(8))}
                    </span>
                  )}
                </div>
              );
            })}

            {placed
              .filter((item) => item.lane < MAX_LANES)
              .map((item) => (
                <div
                  key={`${week[0]}-${item.key}`}
                  style={{
                    gridColumn: `${item.from + 1} / ${item.to + 2}`,
                    gridRow: item.lane + 2,
                  }}
                  className="z-10 flex min-w-0 flex-col px-1"
                >
                  <ItemBox item={item} />
                </div>
              ))}

            {hiddenCount.map((count, column) => {
              if (count === 0) return null;
              const day = week[column];
              const dayItems = items.filter(
                (item) => item.start <= day && item.end >= day,
              );
              return (
                <div
                  key={`more-${day}`}
                  style={{ gridColumn: column + 1, gridRow: MAX_LANES + 2 }}
                  // 펼친 목록이 다음 주 일정 위로 올라오게
                  className={cn('px-1', openDay === day ? 'z-30' : 'z-10')}
                >
                  <Popover
                    isOpen={openDay === day}
                    onClose={() => setOpenDay(null)}
                    panelClassName="left-0 w-[220px] gap-1 p-3"
                    trigger={
                      <button
                        type="button"
                        aria-expanded={openDay === day}
                        onClick={() => setOpenDay(openDay === day ? null : day)}
                        className="cursor-pointer px-1.5 text-[11px] leading-normal font-medium text-fg-sub hover:text-fg"
                      >
                        +{count}개 더
                      </button>
                    }
                  >
                    <p className="pb-1 text-xs leading-normal font-semibold">
                      {formatWithWeekday(day)}
                    </p>
                    {dayItems.map((item) => (
                      <ItemBox key={item.key} item={item} />
                    ))}
                  </Popover>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
};

export default ScheduleCalendar;
