import { TASK_MARK, TASK_STATUS } from '@/components/task/taskLabels';
import StatusDot from '@/components/ui/StatusDot';
import { cn } from '@/lib/cn';
import { formatMonthDay } from '@/lib/date';
import { JOB_LABEL } from '@/types/code';

import type {
  TaskGroup,
  TaskListChild,
  TaskListItem,
} from '@/features/task/types';
import type { KeyboardEvent, ReactNode } from 'react';

interface TaskTableProps {
  groups: TaskGroup[];
  // 방금 만든 태스크 (10i 강조)
  highlightId?: number;
  onSelect: (id: number) => void;
  // 요구사항 줄의 + 태스크 (요구사항 없는 묶음이면 null)
  onAddToRequirement: (requirementId: number | null) => void;
  empty?: ReactNode;
}

// 정렬은 칸마다 (cn이 text-left · text-center 충돌을 정리하지 않음)
// 화면 윗부분(PageTop) 바로 아래에 붙어, 표를 내려도 칸 이름이 계속 보임
// 표 선은 붙은 칸을 따라오지 않아 안쪽 그림자로 그림. 필터 목록이 위에 펼쳐지게 PageTop(z-5)보다 아래
const HEAD_CLASS =
  'sticky top-[calc(var(--page-sticky-top)+var(--page-top-height,0px))] z-[4] bg-surface px-4 py-3 text-[13px] font-semibold text-fg shadow-[inset_0_-1px_0_var(--color-line)]';
const CELL_CLASS = 'px-4 py-3.5';

const NO_REQUIREMENT_LABEL = '연결 요구사항 없음';

const formatPeriod = (task: TaskListItem) =>
  task.startDate && task.endDate
    ? `${formatMonthDay(task.startDate)} ~ ${formatMonthDay(task.endDate)}`
    : '—';

// 10c 요구사항별로 묶은 태스크 표 (세부 작업은 └ 들여쓰기)
const TaskTable = ({
  groups,
  highlightId,
  onSelect,
  onAddToRequirement,
  empty,
}: TaskTableProps) => {
  const handleKeyDown = (
    event: KeyboardEvent<HTMLTableRowElement>,
    id: number,
  ) => {
    if (event.target !== event.currentTarget) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onSelect(id);
  };

  // 세부 태스크는 목록에서 담당 직무 · 기간을 받지 않아 비워 둠
  const renderRow = (task: TaskListChild | TaskListItem) => {
    const item = 'children' in task ? task : null;
    const isChild = item === null;
    const isCanceled = task.status === 'CANCELED';
    return (
      <tr
        key={`task-${task.taskId}`}
        tabIndex={0}
        aria-label={`${task.label} ${task.title}`}
        onClick={() => onSelect(task.taskId)}
        onKeyDown={(event) => handleKeyDown(event, task.taskId)}
        className={cn(
          'cursor-pointer border-b border-line focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary',
          task.taskId === highlightId ? 'bg-primary-soft' : 'hover:bg-subtle',
          isCanceled && 'text-fg-muted',
        )}
      >
        <td className={cn(CELL_CLASS, isChild ? 'pl-11' : 'pl-7')}>
          <span className="flex items-center gap-2.5">
            {isChild && (
              <span aria-hidden="true" className="text-fg-faint">
                └
              </span>
            )}
            <span className={cn('truncate', isCanceled && 'line-through')}>
              {task.label} {task.title}
            </span>
            {item?.mark && (
              <StatusDot
                color={TASK_MARK[item.mark].color}
                label={TASK_MARK[item.mark].label}
              />
            )}
            {task.taskId === highlightId && (
              <span className="rounded bg-surface px-1.5 py-0.5 text-[11px] text-primary">
                새로 추가
              </span>
            )}
          </span>
        </td>
        <td className={cn(CELL_CLASS, 'text-center')}>
          <span className="inline-flex items-center gap-2.5">
            <StatusDot
              color={TASK_STATUS[task.status].color}
              label={TASK_STATUS[task.status].label}
            />
            {item?.blocked && <StatusDot color="orange" label="막힘" />}
          </span>
        </td>
        <td
          className={cn(
            CELL_CLASS,
            'text-center',
            isCanceled && 'line-through',
          )}
        >
          {task.assignee?.name ?? '—'}
        </td>
        <td
          className={cn(
            CELL_CLASS,
            'text-center',
            isCanceled && 'line-through',
          )}
        >
          {item?.role ? JOB_LABEL[item.role] : '—'}
        </td>
        {/* AI가 정한 예상 기간은 흐리게 (고치거나 확인하면 진하게) */}
        <td
          className={cn(
            CELL_CLASS,
            'text-center',
            item && !item.periodConfirmed && 'text-fg-muted',
          )}
        >
          {item && !isCanceled ? formatPeriod(item) : '—'}
        </td>
      </tr>
    );
  };

  return (
    <table className="w-full table-fixed border-collapse text-[13px] leading-normal">
      <colgroup>
        <col />
        <col className="w-[180px]" />
        <col className="w-[96px]" />
        <col className="w-[104px]" />
        <col className="w-[236px]" />
      </colgroup>
      <thead>
        <tr>
          <th className={`${HEAD_CLASS} text-left`}>태스크</th>
          <th className={`${HEAD_CLASS} text-center`}>상태</th>
          <th className={`${HEAD_CLASS} text-center`}>담당</th>
          <th className={`${HEAD_CLASS} text-center`}>역할</th>
          <th className={`${HEAD_CLASS} text-center`}>기간</th>
        </tr>
      </thead>
      <tbody>
        {groups.length === 0 && empty ? (
          <tr>
            <td colSpan={5}>{empty}</td>
          </tr>
        ) : (
          groups.map((group, groupIndex) => {
            const { requirement, done, total } = group;
            const groupKey = requirement?.requirementId ?? 'none';
            return [
              // 요구사항 묶음 사이를 띄워 어느 요구사항의 태스크인지 헷갈리지 않게
              groupIndex > 0 && (
                <tr key={`gap-${groupKey}`} aria-hidden="true">
                  <td colSpan={5} className="h-6 p-0" />
                </tr>
              ),
              <tr
                key={`requirement-${groupKey}`}
                className="border-y border-line bg-subtle"
              >
                <td colSpan={3} className="px-4 py-3.5">
                  {requirement ? (
                    <span className="flex items-center gap-2.5">
                      <span className="shrink-0 rounded-md bg-surface px-2 py-0.5 text-xs font-semibold text-primary">
                        {requirement.label}
                      </span>
                      <span className="truncate font-semibold">
                        {requirement.text}
                      </span>
                    </span>
                  ) : (
                    <span className="font-semibold text-fg-sub">
                      {NO_REQUIREMENT_LABEL}
                    </span>
                  )}
                </td>
                <td colSpan={2} className="px-4 py-3.5 text-right">
                  {total === 0 ? (
                    <span className="text-fg-sub">
                      태스크 없음
                      <button
                        type="button"
                        onClick={() =>
                          onAddToRequirement(requirement?.requirementId ?? null)
                        }
                        className="ml-3 cursor-pointer font-medium text-primary"
                      >
                        + 태스크
                      </button>
                    </span>
                  ) : (
                    <span
                      className={
                        done === total ? 'text-success' : 'text-fg-sub'
                      }
                    >
                      완료 {done} / {total}
                    </span>
                  )}
                </td>
              </tr>,
              ...group.tasks.flatMap((task) => [
                renderRow(task),
                ...task.children.map(renderRow),
              ]),
            ];
          })
        )}
      </tbody>
    </table>
  );
};

export default TaskTable;
