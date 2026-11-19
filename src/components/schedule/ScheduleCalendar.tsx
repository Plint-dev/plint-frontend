import { useEffect, useRef, useState } from 'react';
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
  // 링크로 넘길 값 (버전이면 그 버전을 뒤 버전으로 비교 화면 열기)
  linkState?: Record<string, unknown>;
  // 누르면 열 것 (내가 만든 일정 고치기)
  onClick?: () => void;
  // 같은 날 맨 위 줄에 (팀 일정)
  isPinned?: boolean;
}

interface ScheduleCalendarProps {
  weeks: string[][];
  today: string;
  // 이 범위 밖 날짜는 연하게 (지난달 · 다음 달 · 기간 밖)
  rangeStart: string;
  rangeEnd: string;
  items: CalendarItem[];
}

// 한 칸에 보이는 일정 줄 수는 칸 높이로 정함 (한 달이 스크롤 없이 보이게). 넘치면 +N개 더
const DATE_ROW = 32;
const LANE_HEIGHT = 23;
const MORE_ROW = 20;
const MIN_LANES = 1;
const MAX_LANES_LIMIT = 4;
const lanesFor = (rowHeight: number) =>
  Math.max(
    MIN_LANES,
    Math.min(
      MAX_LANES_LIMIT,
      Math.floor((rowHeight - DATE_ROW - MORE_ROW - 8) / LANE_HEIGHT),
    ),
  );

// 일요일 빨강 · 토요일 파랑
const weekendClass = (column: number) =>
  column === 0 ? 'text-danger' : column === 6 ? 'text-primary' : undefined;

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
    // 팀 일정 먼저(위 줄), 그다음 이른 날 · 긴 일정 순
    .sort(
      (a, b) =>
        Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)) ||
        a.from - b.from ||
        b.to - b.from - (a.to - a.from),
    );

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
      state={item.linkState}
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
  // 주 한 줄 높이를 재서 보일 일정 줄 수를 정함
  const weeksRef = useRef<HTMLDivElement>(null);
  const [maxLanes, setMaxLanes] = useState(3);
  useEffect(() => {
    const element = weeksRef.current;
    if (!element) return;
    const observer = new ResizeObserver(() => {
      const first = element.firstElementChild;
      if (first) setMaxLanes(lanesFor(first.getBoundingClientRect().height));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const MAX_LANES = maxLanes;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div aria-hidden="true" className="grid grid-cols-7 border-b border-line">
        {WEEKDAYS.map((name, column) => (
          <span
            key={name}
            className={cn(
              'px-2 pb-2 text-xs leading-normal',
              weekendClass(column) ?? 'text-fg-sub',
            )}
          >
            {name}
          </span>
        ))}
      </div>

      <div ref={weeksRef} className="flex min-h-0 flex-1 flex-col">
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
              // 주마다 남은 높이를 똑같이 나눔. 줄 수는 maxLanes(+N개 더 한 줄)
              style={{
                gridTemplateRows: `${DATE_ROW}px repeat(${MAX_LANES + 1}, auto) 1fr`,
              }}
              className="grid min-h-0 flex-1 grid-cols-7 gap-y-[3px] border-b border-line pb-1 last:border-b-0"
            >
              {week.map((day, column) => {
                const isToday = day === today;
                const isOutside = day < rangeStart || day > rangeEnd;
                return (
                  <div
                    key={day}
                    style={{ gridColumn: column + 1, gridRow: '1 / -1' }}
                    className={cn(
                      'border-l border-line pt-1.5 pl-2 first:border-l-0',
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
                          weekendClass(column) ?? 'text-fg-sub',
                          // 범위 밖 날짜는 흐리게 (주말 색은 유지)
                          isOutside &&
                            (weekendClass(column)
                              ? 'opacity-40'
                              : 'text-fg-faint'),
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
                // 펼친 목록도 팀 일정이 맨 위
                const dayItems = items
                  .filter((item) => item.start <= day && item.end >= day)
                  .sort(
                    (a, b) =>
                      Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned)),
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
                          onClick={() =>
                            setOpenDay(openDay === day ? null : day)
                          }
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
    </div>
  );
};

export default ScheduleCalendar;
