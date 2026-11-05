import { useCallback, useState } from 'react';

import KindFilterPopover from '@/components/schedule/KindFilterPopover';
import LegendPopover from '@/components/schedule/LegendPopover';
import PeriodPopover from '@/components/schedule/PeriodPopover';
import ScheduleCalendar from '@/components/schedule/ScheduleCalendar';
import ScheduleCreateModal from '@/components/schedule/ScheduleCreateModal';
import {
  addMonths,
  endOfMonth,
  formatDot,
  formatMonth,
  startOfMonth,
  weeksBetween,
} from '@/components/schedule/scheduleDate';
import {
  SCHEDULE_KIND,
  SCHEDULE_KINDS,
} from '@/components/schedule/scheduleLabels';
import Button from '@/components/ui/Button';
import useToast from '@/components/ui/useToast';
import { canSeeScheduleTasks } from '@/lib/permission';
import { MOCK_LAYOUT } from '@/mocks/layout';
import {
  MOCK_SCHEDULE_EVENTS,
  MOCK_SCHEDULE_TASKS,
  MOCK_SCHEDULE_TODAY,
  MOCK_SCHEDULE_VIEWER,
} from '@/mocks/schedule';

import type { SchedulePeriod } from '@/components/schedule/PeriodPopover';
import type { CalendarItem } from '@/components/schedule/ScheduleCalendar';
import type { ScheduleDraft } from '@/components/schedule/ScheduleCreateModal';
import type { ScheduleEvent, ScheduleKind } from '@/mocks/schedule';

// 내 태스크만 켜고 끈 상태를 다음 방문에도 유지
const MY_TASKS_KEY = 'plint:schedule-my-tasks';

const readMyTasksOnly = () => {
  try {
    return localStorage.getItem(MY_TASKS_KEY) !== 'false';
  } catch {
    return true;
  }
};

const saveMyTasksOnly = (value: boolean) => {
  try {
    localStorage.setItem(MY_TASKS_KEY, String(value));
  } catch {
    // 저장이 막힌 브라우저면 이번 방문만 유지
  }
};

const eventLabel = (event: ScheduleEvent) => {
  const icon = SCHEDULE_KIND[event.kind].icon;
  const time = event.startTime ? ` ${event.startTime}` : '';
  return `${icon ? `${icon} ` : ''}${event.title}${time}`;
};

// 12a 일정 · 캘린더 (관리자 · 기획) · 12f 내 태스크만 (개발 직무)
const SchedulePage = () => {
  const { showToast } = useToast();
  // TODO: authStore 연결 후 로그인 사용자 값으로 교체
  const hasTasks = canSeeScheduleTasks(MOCK_LAYOUT);
  // TODO: 오늘은 실제 날짜(Asia/Seoul)로 교체. 지금은 목업 데이터가 있는 날
  const today = MOCK_SCHEDULE_TODAY;

  // TODO: 일정 API 연결. 지금은 받은 목록을 화면에서 거름
  const [events, setEvents] = useState(() => [...MOCK_SCHEDULE_EVENTS]);
  const [month, setMonth] = useState(startOfMonth(today));
  const [period, setPeriod] = useState<SchedulePeriod | null>(null);
  const [kinds, setKinds] = useState<ScheduleKind[]>(SCHEDULE_KINDS);
  const [isMyTasksOnly, setIsMyTasksOnly] = useState(readMyTasksOnly);
  const [openTarget, setOpenTarget] = useState<
    'period' | 'kind' | 'legend' | null
  >(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const close = useCallback(() => setOpenTarget(null), []);
  const toggle = (target: 'period' | 'kind' | 'legend') =>
    setOpenTarget(openTarget === target ? null : target);

  const rangeStart = period?.start ?? month;
  const rangeEnd = period?.end ?? endOfMonth(month);
  const weeks = weeksBetween(rangeStart, rangeEnd);
  const viewStart = weeks[0][0];
  const viewEnd = weeks[weeks.length - 1][6];

  const eventItems: CalendarItem[] = events
    .filter((event) => kinds.includes(event.kind))
    .map((event) => ({
      key: `event-${event.id}`,
      start: event.startDate,
      end: event.endDate,
      label: eventLabel(event),
      title: eventLabel(event),
      className: SCHEDULE_KIND[event.kind].className,
      link: event.link,
    }));

  const taskItems: CalendarItem[] = hasTasks
    ? MOCK_SCHEDULE_TASKS.filter(
        (task) => !isMyTasksOnly || task.assignee === MOCK_SCHEDULE_VIEWER,
      ).map((task) => {
        const label = task.blockedBy
          ? `잠김 · ${task.label} · ${task.blockedBy} 결정 전까지 시작 못 함`
          : `${task.label} ${task.title}`;
        return {
          key: `task-${task.id}`,
          start: task.startDate,
          end: task.endDate,
          label,
          title: label,
          className: task.blockedBy
            ? 'border border-dashed border-conflict bg-surface font-normal text-conflict'
            : 'border border-primary bg-surface font-normal text-fg',
          link: `/tasks/${task.id}`,
        };
      })
    : [];

  // 태스크 막대가 위 줄을 먼저 차지 (12f)
  const items = [...taskItems, ...eventItems];
  const visibleCount = items.filter(
    (item) => item.start <= rangeEnd && item.end >= rangeStart,
  ).length;
  const hasMyTasksInView = taskItems.some(
    (item) => item.start <= viewEnd && item.end >= viewStart,
  );

  const goToday = () => {
    setPeriod(null);
    setMonth(startOfMonth(today));
  };

  const handleCreate = (draft: ScheduleDraft) => {
    // TODO: 일정 추가 API 연결. 실패하면 창을 닫지 않고 "일정 저장 중 오류가 발생했습니다. 다시 시도해 주세요." 토스트
    const created: ScheduleEvent = {
      id: Math.max(0, ...events.map((event) => event.id)) + 1,
      kind: draft.visibility === 'PERSONAL' ? 'PERSONAL' : 'TEAM',
      title: draft.title,
      startDate: draft.startDate,
      endDate: draft.endDate,
      startTime: draft.startTime,
      endTime: draft.endTime,
      visibility: draft.visibility,
      memo: draft.memo,
    };
    setEvents([...events, created]);
    // 추가한 일정이 안 보이면 그 달로 이동
    if (draft.startDate < rangeStart || draft.startDate > rangeEnd) {
      setPeriod(null);
      setMonth(startOfMonth(draft.startDate));
    }
    // 추가한 일정 종류(팀 · 개인)를 꺼 뒀으면 다시 켬
    if (!kinds.includes(created.kind)) {
      setKinds(
        SCHEDULE_KINDS.filter(
          (kind) => kind === created.kind || kinds.includes(kind),
        ),
      );
    }
    showToast({ message: '일정을 추가했어요' });
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-start justify-between">
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          일정
        </h1>
        <LegendPopover
          isOpen={openTarget === 'legend'}
          hasTasks={hasTasks}
          onToggle={() => toggle('legend')}
          onClose={close}
        />
      </div>

      <div className="flex items-center gap-2">
        <Button variant="secondary" size="sm" onClick={goToday}>
          오늘
        </Button>
        <PeriodPopover
          period={period}
          baseMonth={month}
          isOpen={openTarget === 'period'}
          onToggle={() => toggle('period')}
          onClose={close}
          onApply={(next) => {
            setPeriod(next);
            setMonth(startOfMonth(next.start));
            close();
          }}
        />
        <KindFilterPopover
          kinds={kinds}
          isOpen={openTarget === 'kind'}
          onToggle={() => toggle('kind')}
          onClose={close}
          onChange={setKinds}
        />
        {hasTasks && (
          <label className="ml-auto flex cursor-pointer items-center gap-2 text-[13px] leading-normal">
            <input
              type="checkbox"
              checked={isMyTasksOnly}
              onChange={(event) => {
                setIsMyTasksOnly(event.target.checked);
                saveMyTasksOnly(event.target.checked);
              }}
              className="size-4 cursor-pointer accent-primary"
            />
            내 태스크만
          </label>
        )}
      </div>

      <section
        aria-label="캘린더"
        className="flex flex-col gap-4 rounded-xl bg-subtle px-5 pt-5 pb-5"
      >
        <div className="flex items-center justify-between">
          {period ? (
            <div className="flex items-center gap-2">
              <h2 className="text-lg leading-normal font-semibold">
                {formatDot(period.start)} ~ {formatDot(period.end)}
              </h2>
              <button
                type="button"
                onClick={goToday}
                className="cursor-pointer text-[13px] leading-normal text-fg-sub hover:text-fg"
              >
                기간 해제
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="이전 달"
                onClick={() => setMonth(addMonths(month, -1))}
                className="flex size-7 cursor-pointer items-center justify-center rounded-md text-fg-sub hover:bg-secondary"
              >
                ‹
              </button>
              <h2 className="text-lg leading-normal font-semibold">
                {formatMonth(month)}
              </h2>
              <button
                type="button"
                aria-label="다음 달"
                onClick={() => setMonth(addMonths(month, 1))}
                className="flex size-7 cursor-pointer items-center justify-center rounded-md text-fg-sub hover:bg-secondary"
              >
                ›
              </button>
            </div>
          )}
          <Button
            variant="secondary"
            size="sm"
            className="bg-secondary"
            onClick={() => setIsCreateOpen(true)}
          >
            + 일정
          </Button>
        </div>

        <ScheduleCalendar
          weeks={weeks}
          today={today}
          rangeStart={rangeStart}
          rangeEnd={rangeEnd}
          items={items}
        />

        {visibleCount === 0 && (
          <p className="py-2 text-center text-[13px] leading-normal text-fg-sub">
            이 기간에 일정이 없어요
          </p>
        )}
        {hasTasks && isMyTasksOnly && !hasMyTasksInView && visibleCount > 0 && (
          <p className="py-2 text-center text-[13px] leading-normal text-fg-sub">
            담당 중인 태스크가 없습니다.
          </p>
        )}
      </section>

      <ScheduleCreateModal
        isOpen={isCreateOpen}
        defaultDate={
          rangeStart <= today && today <= rangeEnd ? today : rangeStart
        }
        onClose={() => setIsCreateOpen(false)}
        onSubmit={handleCreate}
      />
    </div>
  );
};

export default SchedulePage;
