import { TASK_MARK, TASK_STATUS } from '@/components/task/taskLabels';
import StatusDot from '@/components/ui/StatusDot';
import { cn } from '@/lib/cn';
import { JOB_LABEL } from '@/types/code';

import type { Task, TaskChild, TaskGroup } from '@/mocks/task';
import type { KeyboardEvent, ReactNode } from 'react';

interface TaskTableProps {
  groups: TaskGroup[];
  // 방금 만든 태스크 (10i 강조)
  highlightId?: number;
  onSelect: (id: number) => void;
  onAddToRequirement: (label: string) => void;
  empty?: ReactNode;
}

const HEAD_CLASS = 'px-4 py-3 text-left text-[13px] font-normal text-fg-sub';
const CELL_CLASS = 'px-4 py-3.5';

// 완료 수는 상위 태스크만 셈 (세부 작업 · 취소 제외)
const countDone = (tasks: Task[]) => {
  const active = tasks.filter((task) => task.status !== 'CANCELED');
  return {
    done: active.filter((task) => task.status === 'DONE').length,
    total: active.length,
  };
};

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

  const renderRow = (
    task: TaskChild & Partial<Pick<Task, 'isBlocked' | 'mark'>>,
    isChild: boolean,
  ) => {
    const isCanceled = task.status === 'CANCELED';
    return (
      <tr
        key={task.id}
        tabIndex={0}
        aria-label={`${task.label} ${task.title}`}
        onClick={() => onSelect(task.id)}
        onKeyDown={(event) => handleKeyDown(event, task.id)}
        className={cn(
          'cursor-pointer border-b border-line focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary',
          task.id === highlightId ? 'bg-primary-soft' : 'hover:bg-subtle',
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
            {task.mark && (
              <StatusDot
                color={TASK_MARK[task.mark].color}
                label={TASK_MARK[task.mark].label}
              />
            )}
            {task.id === highlightId && (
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
            {task.isBlocked && <StatusDot color="orange" label="막힘" />}
          </span>
        </td>
        <td className={cn(CELL_CLASS, isCanceled && 'line-through')}>
          {task.assignee}
        </td>
        <td className={cn(CELL_CLASS, isCanceled && 'line-through')}>
          {JOB_LABEL[task.role]}
        </td>
        <td className={CELL_CLASS}>{isCanceled ? '—' : task.period}</td>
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
        <tr className="border-b border-line">
          <th className={HEAD_CLASS}>태스크</th>
          <th className={`${HEAD_CLASS} text-center`}>상태</th>
          <th className={HEAD_CLASS}>담당</th>
          <th className={HEAD_CLASS}>역할</th>
          <th className={HEAD_CLASS}>기간</th>
        </tr>
      </thead>
      <tbody>
        {groups.length === 0 && empty ? (
          <tr>
            <td colSpan={5}>{empty}</td>
          </tr>
        ) : (
          groups.map((group) => {
            const { done, total } = countDone(group.tasks);
            return [
              <tr
                key={group.requirement.label}
                className="border-b border-line bg-subtle"
              >
                <td colSpan={3} className="px-4 py-3.5">
                  {group.requirement.label} {group.requirement.text}
                </td>
                <td colSpan={2} className="px-4 py-3.5 text-right">
                  {total === 0 ? (
                    <span className="text-fg-sub">
                      태스크 없음
                      <button
                        type="button"
                        onClick={() =>
                          onAddToRequirement(group.requirement.label)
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
                renderRow(task, false),
                ...task.children.map((child) => renderRow(child, true)),
              ]),
            ];
          })
        )}
      </tbody>
    </table>
  );
};

export default TaskTable;
