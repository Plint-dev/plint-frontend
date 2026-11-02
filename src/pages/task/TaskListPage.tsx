import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import TaskCreatePanel from '@/components/task/TaskCreatePanel';
import TaskFilters from '@/components/task/TaskFilters';
import {
  DEFAULT_TASK_FILTERS,
  TASK_ROLES,
  TASK_STATUSES,
} from '@/components/task/taskLabels';
import TaskTable from '@/components/task/TaskTable';
import UnlinkedPrPopover from '@/components/task/UnlinkedPrPopover';
import Button from '@/components/ui/Button';
import SegmentedControl from '@/components/ui/SegmentedControl';
import useToast from '@/components/ui/useToast';
import { MOCK_REQUIREMENTS } from '@/mocks/requirement';
import {
  MOCK_GITHUB_CONNECTED,
  MOCK_TASKS_GENERATED,
  MOCK_TASK_HAS_DOCUMENT,
  MOCK_TASK_STATE,
  MOCK_TASK_VIEWER,
  MOCK_UNLINKED_PRS,
  setMockTaskGroups,
} from '@/mocks/task';

import type { TaskDraft } from '@/components/task/TaskCreatePanel';
import type { TaskFilterValues } from '@/components/task/taskLabels';
import type { Task, TaskChild, TaskGroup, TaskStatus } from '@/mocks/task';
import type { Job } from '@/types/code';

// 갱신안을 적용하고 돌아왔을 때 (10m)
export interface TaskListLocationState {
  applied?: { count: number; notifiedCount: number };
}

const UNDO_MS = 5000;

const NO_REQUIREMENT_LABEL = '연결 요구사항 없음';

const EMPTY_BOX =
  'flex flex-col items-center gap-4 rounded-xl bg-subtle px-6 py-12 leading-normal';

const countBy = <K extends string>(keys: K[], items: { key: K }[]) =>
  Object.fromEntries(
    keys.map((key) => [key, items.filter((item) => item.key === key).length]),
  ) as Record<K, number>;

// 10 태스크 목록: 빈 상태 (10a · 10b), 갱신 배너 (10c), 필터 (10d · 10e),
// 번호 없는 PR (10f), 태스크 추가 (10g ~ 10i), 갱신안 적용 뒤 (10m). 개발 직무 전용 (메뉴에서 나뉨)
const TaskListPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();

  const [isGenerated, setIsGenerated] = useState(MOCK_TASKS_GENERATED);
  const [isGenerating, setIsGenerating] = useState(false);
  // TODO: 태스크 목록 API(TSK-02) · 대기 중 갱신안 API(TSK-06) 연결
  const [groups, setGroups] = useState(MOCK_TASK_STATE.groups);
  const [pendingUpdate, setPendingUpdate] = useState(
    MOCK_TASK_STATE.pendingUpdate,
  );
  const [skipped, setSkipped] = useState(MOCK_TASK_STATE.skipped);
  const [unlinkedPrs, setUnlinkedPrs] = useState(MOCK_UNLINKED_PRS);
  const [scope, setScope] = useState<'ALL' | 'MINE'>('ALL');
  const [filters, setFilters] =
    useState<TaskFilterValues>(DEFAULT_TASK_FILTERS);
  const [createTarget, setCreateTarget] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<number>();

  // 갱신안을 적용하고 들어오면 실행 취소 토스트를 한 번 띄움
  useEffect(() => {
    const state = location.state as TaskListLocationState | null;
    if (!state?.applied) return;
    const { count, notifiedCount } = state.applied;
    navigate(location.pathname, { replace: true, state: null });
    showToast({
      message: `갱신안 ${count}개를 적용했어요. 담당자 ${notifiedCount}명에게 알렸어요.`,
      duration: UNDO_MS,
      action: {
        label: '실행 취소',
        // TODO: 실행 취소 API(TSK-11) 연결. 알림은 5초 뒤에 나감
        onClick: () => {
          MOCK_TASK_STATE.undo?.();
          setGroups(MOCK_TASK_STATE.groups);
          setPendingUpdate(MOCK_TASK_STATE.pendingUpdate);
          setSkipped(MOCK_TASK_STATE.skipped);
          showToast({ message: '갱신안 적용을 취소했어요' });
        },
      },
    });
    // 들어올 때 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const allTasks = groups.flatMap((group) =>
    group.tasks.flatMap((task): TaskChild[] => [task, ...task.children]),
  );
  const topTasks = groups.flatMap((group) => group.tasks);

  const matches = (task: TaskChild & { isBlocked?: boolean }) =>
    (scope === 'ALL' || task.assignee === MOCK_TASK_VIEWER) &&
    filters.roles.includes(task.role) &&
    filters.statuses.includes(task.status) &&
    (!filters.isBlockedOnly || Boolean(task.isBlocked));

  const isFiltered =
    scope === 'MINE' ||
    filters.roles.length !== TASK_ROLES.length ||
    filters.statuses.length !== TASK_STATUSES.length ||
    filters.isBlockedOnly;

  // 세부 작업이 맞으면 상위 태스크도 같이 보여 줌. 거르면 빈 요구사항 줄은 숨김
  const visibleGroups: TaskGroup[] = groups
    .map((group) => ({
      ...group,
      tasks: group.tasks
        .map((task) => ({ ...task, children: task.children.filter(matches) }))
        .filter((task) => matches(task) || task.children.length > 0),
    }))
    .filter((group) => !isFiltered || group.tasks.length > 0);

  const handleCreate = (draft: TaskDraft) => {
    const nextNo = Math.max(...topTasks.map((task) => task.id)) + 1;
    const parent = topTasks.find((task) => task.label === draft.parentLabel);
    const base = {
      title: draft.title,
      status: 'TODO' as TaskStatus,
      assignee: draft.assignee,
      role: draft.role,
      period: draft.period,
    };
    let createdId: number;
    let createdLabel: string;
    let nextGroups: TaskGroup[];

    if (parent) {
      // 상위 태스크를 고르면 세부 작업 번호 (T-08-2)
      createdId = parent.id * 10 + parent.children.length + 1;
      createdLabel = `${parent.label}-${parent.children.length + 1}`;
      nextGroups = groups.map((group) => ({
        ...group,
        tasks: group.tasks.map((task) =>
          task.id === parent.id
            ? {
                ...task,
                children: [
                  ...task.children,
                  {
                    id: createdId,
                    label: createdLabel,
                    ...base,
                    isBlocked: draft.isBlocked,
                  },
                ],
              }
            : task,
        ),
      }));
    } else {
      createdId = nextNo;
      createdLabel = `T-${String(nextNo).padStart(2, '0')}`;
      const created: Task = {
        id: createdId,
        label: createdLabel,
        ...base,
        isBlocked: draft.isBlocked,
        children: [],
      };
      // 요구사항 없이 만든 태스크는 한 줄로 모음
      const label = draft.requirementLabel || NO_REQUIREMENT_LABEL;
      const hasGroup = groups.some(
        (group) => group.requirement.label === label,
      );
      const requirement = MOCK_REQUIREMENTS.find(
        (item) => item.label === label,
      );
      nextGroups = hasGroup
        ? groups.map((group) =>
            group.requirement.label === label
              ? { ...group, tasks: [...group.tasks, created] }
              : group,
          )
        : [
            ...groups,
            {
              requirement: {
                label,
                text: requirement?.text ?? '',
              },
              tasks: [created],
            },
          ];
    }

    setMockTaskGroups(nextGroups);
    setGroups(nextGroups);
    setCreateTarget(null);
    setHighlightId(createdId);
    showToast({
      message: `${createdLabel} 태스크를 만들었어요`,
      action: {
        label: '보기',
        onClick: () => navigate(`/tasks/${createdId}`),
      },
    });
  };

  // TODO: 첫 태스크 생성 API(TSK-01, 202) 연결 후 진행 상태 확인
  const generate = () => {
    setIsGenerating(true);
    window.setTimeout(() => {
      setIsGenerating(false);
      setIsGenerated(true);
    }, 1200);
  };

  const heading = (
    <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
      태스크
    </h1>
  );

  if (!MOCK_TASK_HAS_DOCUMENT || !isGenerated) {
    return (
      <div className="flex flex-col gap-6">
        {heading}
        <div className={EMPTY_BOX}>
          {MOCK_TASK_HAS_DOCUMENT ? (
            <>
              <p className="text-base font-semibold">아직 태스크가 없어요</p>
              <Button isLoading={isGenerating} onClick={generate}>
                {isGenerating ? '태스크 만드는 중…' : '태스크 만들기'}
              </Button>
            </>
          ) : (
            <p className="text-base font-semibold">아직 기획서가 없어요</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {heading}

      {pendingUpdate && (
        <div className="flex items-center gap-4 rounded-xl bg-warning-soft px-4 py-3.5 leading-normal">
          <div className="flex flex-1 flex-col gap-2">
            <p className="text-sm font-semibold text-warning">
              {pendingUpdate.version}에서 요구사항이 바뀌어 태스크 갱신안이
              생겼어요
            </p>
            <p className="flex gap-1.5 text-xs font-medium">
              <span className="rounded bg-success-soft px-2 py-0.5 text-success">
                + 추가 {pendingUpdate.counts.add}
              </span>
              <span className="rounded bg-primary-soft px-2 py-0.5 text-primary">
                수정 {pendingUpdate.counts.modify}
              </span>
              <span className="rounded bg-danger-soft px-2 py-0.5 text-danger">
                삭제 {pendingUpdate.counts.delete}
              </span>
            </p>
          </div>
          <Button variant="warning" onClick={() => navigate('/tasks/updates')}>
            갱신안 보기
          </Button>
        </div>
      )}

      {!pendingUpdate && skipped && (
        <div className="flex items-center gap-4 rounded-xl bg-subtle py-2 pr-2 pl-4 text-[13px] leading-normal font-medium">
          <p className="flex-1">
            뺀 갱신안이 {skipped.count}개 있어요. {skipped.text}
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigate('/tasks/updates')}
          >
            보기
          </Button>
        </div>
      )}

      <div className="flex items-center gap-2">
        <SegmentedControl
          label="보기"
          options={[
            { value: 'ALL', label: '전체' },
            { value: 'MINE', label: '내 태스크' },
          ]}
          value={scope}
          onChange={setScope}
        />
        <span aria-hidden="true" className="mx-1 h-5 w-px bg-line" />
        <TaskFilters
          values={filters}
          counts={{
            roles: countBy<Job>(
              TASK_ROLES,
              allTasks.map((task) => ({ key: task.role })),
            ),
            statuses: countBy<TaskStatus>(
              TASK_STATUSES,
              allTasks.map((task) => ({ key: task.status })),
            ),
            blocked: topTasks.filter((task) => task.isBlocked).length,
          }}
          onChange={setFilters}
        />
        {MOCK_GITHUB_CONNECTED && unlinkedPrs.length > 0 && (
          <UnlinkedPrPopover
            pullRequests={unlinkedPrs}
            tasks={allTasks}
            onLink={(pr, taskLabel) => {
              // TODO: PR 직접 연결 API(TSK-16) 연결
              setUnlinkedPrs(
                unlinkedPrs.filter((item) => item.number !== pr.number),
              );
              showToast({
                message: `PR #${pr.number}을 ${taskLabel}에 연결했어요`,
              });
            }}
          />
        )}
        <span className="flex-1" />
        <Button onClick={() => setCreateTarget('')}>+ 태스크</Button>
      </div>

      <TaskTable
        groups={visibleGroups}
        highlightId={highlightId}
        onSelect={(id) => navigate(`/tasks/${id}`)}
        onAddToRequirement={setCreateTarget}
        empty={
          <div className="flex flex-col items-center gap-3 py-16 leading-normal">
            <p className="text-sm font-semibold">
              고른 조건에 맞는 태스크가 없어요
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setScope('ALL');
                setFilters(DEFAULT_TASK_FILTERS);
              }}
            >
              필터 초기화
            </Button>
          </div>
        }
      />

      {createTarget !== null && (
        <TaskCreatePanel
          initialRequirement={createTarget}
          parentOptions={topTasks}
          onClose={() => setCreateTarget(null)}
          onCreate={handleCreate}
        />
      )}
    </div>
  );
};

export default TaskListPage;
