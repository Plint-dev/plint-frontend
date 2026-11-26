import { useCallback, useState } from 'react';

import KindFilterPopover from '@/components/schedule/KindFilterPopover';
import LegendPopover from '@/components/schedule/LegendPopover';
import PeriodPopover from '@/components/schedule/PeriodPopover';
import ScheduleCalendar from '@/components/schedule/ScheduleCalendar';
import ScheduleEventDetail from '@/components/schedule/ScheduleEventDetail';
import ScheduleCreateModal from '@/components/schedule/ScheduleCreateModal';
import {
  addMonths,
  diffDays,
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
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Button from '@/components/ui/Button';
import Dropdown from '@/components/ui/Dropdown';
import DropdownItem from '@/components/ui/DropdownItem';
import { filterChipClass } from '@/components/ui/filterChip';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import PageTop from '@/components/layout/PageTop';
import CreateButton from '@/components/ui/CreateButton';
import { useMember } from '@/features/auth/member';
import { useCalendar, useScheduleMutations } from '@/features/schedule/hooks';
import { useCurrentProject } from '@/features/team/hooks';
import { getErrorMessage, isApiError } from '@/lib/apiError';
import { todayInSeoul } from '@/lib/date';
import { canSeeScheduleTasks } from '@/lib/permission';

import type { SchedulePeriod } from '@/components/schedule/PeriodPopover';
import type { CalendarItem } from '@/components/schedule/ScheduleCalendar';
import type { ScheduleDraft } from '@/components/schedule/ScheduleCreateModal';
import type { CalendarEvent, ScheduleKind } from '@/features/schedule/types';

// 태스크 필터(전체 · 내 태스크)를 다음 방문에도 유지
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

// 태스크 막대 필터 (태스크 목록의 담당 필터와 같은 모양)
const TASK_SCOPE_LABEL = { ALL: '전체', MINE: '내 태스크' } as const;

// 조회는 최대 6개월. 앞뒤 주까지 받으면 넘칠 때는 고른 기간만 받음
const MAX_QUERY_DAYS = 180;

const SAVE_ERROR_MESSAGES = {
  COMMON_500_INTERNAL_ERROR:
    '일정 저장 중 오류가 발생했습니다. 다시 시도해 주세요.',
};

const eventKind = (event: CalendarEvent): ScheduleKind => {
  if (event.interview) return 'INTERVIEW';
  return event.visibility === 'PERSONAL' ? 'PERSONAL' : 'TEAM';
};

const itemLabel = (kind: ScheduleKind, title: string, time?: string | null) => {
  const icon = SCHEDULE_KIND[kind].icon;
  return `${icon ? `${icon} ` : ''}${title}${time ? ` ${time}` : ''}`;
};

// 12a 일정 · 캘린더 (관리자 · 기획) · 12f 내 태스크만 (개발 직무)
const SchedulePage = () => {
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const hasTasks = canSeeScheduleTasks(useMember().team);
  const { projectsQuery, project } = useCurrentProject();
  const [today] = useState(todayInSeoul);
  const [month, setMonth] = useState(startOfMonth(today));
  const [period, setPeriod] = useState<SchedulePeriod | null>(null);
  const [kinds, setKinds] = useState<ScheduleKind[]>(SCHEDULE_KINDS);
  const [isMyTasksOnly, setIsMyTasksOnly] = useState(readMyTasksOnly);
  const taskScope = isMyTasksOnly ? 'MINE' : 'ALL';
  const [openTarget, setOpenTarget] = useState<
    'period' | 'kind' | 'legend' | null
  >(null);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  // 남이 추가한 팀 일정 보기 (추가한 사람 · 장소 · 메모)
  const [viewingEvent, setViewingEvent] = useState<CalendarEvent | null>(null);
  const close = useCallback(() => setOpenTarget(null), []);
  const toggle = (target: 'period' | 'kind' | 'legend') =>
    setOpenTarget(openTarget === target ? null : target);

  const rangeStart = period?.start ?? month;
  const rangeEnd = period?.end ?? endOfMonth(month);
  const weeks = weeksBetween(rangeStart, rangeEnd);
  const viewStart = weeks[0][0];
  const viewEnd = weeks[weeks.length - 1][6];
  // 지난달 · 다음 달 칸까지 받음 (6개월을 넘으면 고른 기간만)
  const isViewTooLong = diffDays(viewStart, viewEnd) > MAX_QUERY_DAYS;
  const calendarQuery = useCalendar(project?.projectId, {
    from: isViewTooLong ? rangeStart : viewStart,
    to: isViewTooLong ? rangeEnd : viewEnd,
    myTasksOnly: hasTasks && isMyTasksOnly,
  });
  const { createEvent, updateEvent, deleteEvent } = useScheduleMutations(
    project?.projectId,
  );
  const calendar = calendarQuery.data;

  const eventItems: CalendarItem[] = (calendar?.events ?? [])
    .filter((event) => kinds.includes(eventKind(event)))
    .map((event) => {
      const kind = eventKind(event);
      const label = itemLabel(kind, event.title, event.startTime);
      return {
        key: `event-${event.eventId}`,
        start: event.startDate,
        end: event.endDate,
        label,
        // 마우스를 올리면 장소 · 추가한 사람까지
        title: [label, event.location, `작성자 ${event.ownerName}`]
          .filter(Boolean)
          .join(' · '),
        className: SCHEDULE_KIND[kind].className,
        // 팀 일정은 가장 중요해서 같은 날 맨 위 줄에
        isPinned: kind === 'TEAM',
        // 면접 자동 일정은 팀원 모집에서만 바꿈
        // 내 일정은 고치기, 남의 팀 일정은 보기
        onClick:
          event.mine && !event.interview
            ? () => setEditingEvent(event)
            : kind === 'TEAM'
              ? () => setViewingEvent(event)
              : undefined,
      };
    });

  const versionItems: CalendarItem[] = kinds.includes('VERSION')
    ? (calendar?.versions ?? []).map((version) => {
        // 캘린더에는 버전 이름만 (바뀐 수는 마우스를 올리면)
        const label = itemLabel('VERSION', version.version);
        return {
          key: `version-${version.versionId}`,
          start: version.date,
          end: version.date,
          label,
          title:
            version.changeCount > 0
              ? `${label} · 바뀐 요구사항 ${version.changeCount}개`
              : label,
          className: SCHEDULE_KIND.VERSION.className,
          // 이 버전과 바로 앞 버전 비교로 (v4면 v3 → v4)
          link: '/documents/compare',
          linkState: { toId: String(version.versionId) },
        };
      })
    : [];

  // 결정 기한: 내가 담당인 결정 전 이슈만 (서버 CAL-01). 아이콘(◇)으로 종류가 보여서 이슈 번호만
  const decisionItems: CalendarItem[] = kinds.includes('DECISION_DUE')
    ? (calendar?.decisions ?? []).map((decision) => {
        const label = itemLabel('DECISION_DUE', decision.label);
        return {
          key: `decision-${decision.issueId}`,
          start: decision.date,
          end: decision.date,
          label,
          title: `${decision.label} 결정 기한`,
          className: SCHEDULE_KIND.DECISION_DUE.className,
          link: `/issues/${decision.issueId}`,
        };
      })
    : [];

  const allTaskItems: (CalendarItem & { kind: ScheduleKind })[] = hasTasks
    ? (calendar?.tasks ?? []).map((task) => {
        const kind = task.blocked ? 'BLOCKED_TASK' : 'TASK';
        const label = `${task.label} ${task.title}`;
        return {
          kind,
          key: `task-${task.taskId}`,
          start: task.startDate,
          end: task.endDate,
          label,
          title: task.blocked
            ? `잠김 · ${label} · 결정 대기 이슈가 결정되기 전까지 시작할 수 없음`
            : label,
          className: SCHEDULE_KIND[kind].className,
          link: `/tasks/${task.taskId}`,
        };
      })
    : [];
  const taskItems = allTaskItems.filter((item) => kinds.includes(item.kind));

  // 태스크 막대가 위 줄을 먼저 차지 (12f)
  const items = [
    ...taskItems,
    ...versionItems,
    ...decisionItems,
    ...eventItems,
  ];
  const visibleCount = items.filter(
    (item) => item.start <= rangeEnd && item.end >= rangeStart,
  ).length;
  const hasMyTasksInView = allTaskItems.some(
    (item) => item.start <= viewEnd && item.end >= viewStart,
  );

  const goToday = () => {
    setPeriod(null);
    setMonth(startOfMonth(today));
  };

  // 저장한 일정이 보이게: 안 보이는 달이면 그 달로, 종류(팀 · 개인)를 꺼 뒀으면 다시 켬
  const reveal = (draft: ScheduleDraft) => {
    if (draft.startDate < rangeStart || draft.startDate > rangeEnd) {
      setPeriod(null);
      setMonth(startOfMonth(draft.startDate));
    }
    const kind: ScheduleKind =
      draft.visibility === 'PERSONAL' ? 'PERSONAL' : 'TEAM';
    if (!kinds.includes(kind)) {
      setKinds(
        SCHEDULE_KINDS.filter((item) => item === kind || kinds.includes(item)),
      );
    }
  };

  // 실패하면 창을 닫지 않음
  const showSaveError = (error: unknown) => {
    if (isApiError(error, 'COMMON_403_FORBIDDEN')) {
      showApiError(error);
      return;
    }
    showToast({
      type: 'error',
      message: getErrorMessage(error, SAVE_ERROR_MESSAGES),
    });
  };

  const handleSubmit = async (draft: ScheduleDraft) => {
    const body = {
      title: draft.title,
      visibility: draft.visibility,
      startDate: draft.startDate,
      endDate: draft.endDate,
      startTime: draft.startTime,
      endTime: draft.endTime,
    };
    try {
      if (editingEvent) {
        await updateEvent.mutateAsync({
          eventId: editingEvent.eventId,
          // 시간 · 메모 · 장소를 비우면 지움
          body: {
            ...body,
            memo: draft.memo,
            location: draft.location,
            clearTime: !draft.startTime,
          },
        });
      } else {
        await createEvent.mutateAsync({
          ...body,
          memo: draft.memo || undefined,
          location: draft.location || undefined,
        });
      }
    } catch (error) {
      showSaveError(error);
      throw error;
    }
    reveal(draft);
    showToast({
      message: editingEvent ? '일정을 고쳤어요' : '일정을 추가했어요',
    });
  };

  const handleDelete = async () => {
    if (!editingEvent) return;
    try {
      await deleteEvent.mutateAsync(editingEvent.eventId);
    } catch (error) {
      showApiError(error);
      throw error;
    }
    showToast({ message: '일정을 삭제했어요' });
  };

  const closeModal = () => {
    setIsCreateOpen(false);
    setEditingEvent(null);
  };

  if (projectsQuery.isError && !project) {
    return (
      <div className="flex flex-col items-start gap-3 py-16 leading-normal">
        <p className="text-sm font-semibold">
          {getErrorMessage(projectsQuery.error)}
        </p>
        <Button variant="outline" onClick={() => void projectsQuery.refetch()}>
          다시 시도
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <PageTop gap={6}>
        <div className="flex items-start justify-between">
          <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
            일정
          </h1>
          <CreateButton
            disabled={!project}
            onClick={() => setIsCreateOpen(true)}
          >
            일정 추가
          </CreateButton>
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
            hasTasks={hasTasks}
            isOpen={openTarget === 'kind'}
            onToggle={() => toggle('kind')}
            onClose={close}
            onChange={setKinds}
          />
          {hasTasks && (
            <Dropdown
              triggerLabel={`담당, 현재 ${TASK_SCOPE_LABEL[taskScope]}`}
              triggerClassName={filterChipClass(taskScope !== 'ALL')}
              trigger={
                <>
                  담당: {TASK_SCOPE_LABEL[taskScope]}
                  <ArrowDownIcon size={12} />
                </>
              }
            >
              {(['ALL', 'MINE'] as const).map((value) => (
                <DropdownItem
                  key={value}
                  isSelected={taskScope === value}
                  onClick={() => {
                    setIsMyTasksOnly(value === 'MINE');
                    saveMyTasksOnly(value === 'MINE');
                  }}
                >
                  {TASK_SCOPE_LABEL[value]}
                </DropdownItem>
              ))}
            </Dropdown>
          )}
          {/* 필터 줄 오른쪽 끝: 표시 방식 */}
          <span className="flex-1" />
          <LegendPopover
            isOpen={openTarget === 'legend'}
            hasTasks={hasTasks}
            onToggle={() => toggle('legend')}
            onClose={close}
          />
        </div>
      </PageTop>

      <section
        aria-label="캘린더"
        // 일정 칸의 z-index가 고정된 윗부분(PageTop) 위로 올라오지 않게 캘린더 안에 가둠
        // 한 달이 스크롤 없이 보이게 남은 화면 높이에 맞춤 (상단 바 3.5rem · 윗부분 · 간격 1.5rem · 아래 여백 2.5rem)
        style={{
          height:
            'calc(100dvh - 3.5rem - var(--page-top-height, 10rem) - 1.5rem - 2.5rem)',
        }}
        className="isolate flex min-h-[480px] flex-col gap-3 rounded-xl bg-subtle px-5 pt-4 pb-4"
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
        </div>

        <ScheduleCalendar
          weeks={weeks}
          today={today}
          rangeStart={rangeStart}
          rangeEnd={rangeEnd}
          items={items}
        />

        {calendarQuery.isError && !calendar && (
          <div className="flex flex-col items-center gap-3 py-2 leading-normal">
            <p className="text-[13px] text-fg-sub">
              {getErrorMessage(calendarQuery.error)}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void calendarQuery.refetch()}
            >
              다시 시도
            </Button>
          </div>
        )}
        {calendarQuery.isSuccess &&
          hasTasks &&
          isMyTasksOnly &&
          !hasMyTasksInView &&
          visibleCount > 0 && (
            <p className="py-2 text-center text-[13px] leading-normal text-fg-sub">
              담당 중인 태스크가 없습니다.
            </p>
          )}
      </section>

      <ScheduleEventDetail
        event={viewingEvent}
        onClose={() => setViewingEvent(null)}
      />

      <ScheduleCreateModal
        isOpen={isCreateOpen || Boolean(editingEvent)}
        defaultDate={
          rangeStart <= today && today <= rangeEnd ? today : rangeStart
        }
        event={editingEvent}
        onClose={closeModal}
        onSubmit={handleSubmit}
        onDelete={editingEvent ? handleDelete : undefined}
      />
    </div>
  );
};

export default SchedulePage;
