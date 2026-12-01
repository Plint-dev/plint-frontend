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
import PageSizeSelect from '@/components/ui/PageSizeSelect';
import Pagination from '@/components/ui/Pagination';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Dropdown from '@/components/ui/Dropdown';
import DropdownItem from '@/components/ui/DropdownItem';
import { filterChipClass } from '@/components/ui/filterChip';
import TaskPeriodFilter from '@/components/task/TaskPeriodFilter';
import {
  DEFAULT_TASK_PERIOD,
  matchesTaskPeriod,
} from '@/components/task/taskPeriod';
import { todayInSeoul } from '@/lib/date';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import PageTop from '@/components/layout/PageTop';
import CreateButton from '@/components/ui/CreateButton';
import { useMember } from '@/features/auth/member';
import { documentUploadPath } from '@/lib/documentUploadPath';
import { canUploadDocument } from '@/lib/permission';
import { useAiJob } from '@/features/document/hooks';
import {
  useCreateTask,
  useGenerateTasks,
  useLinkPullRequest,
  usePendingUpdates,
  useRefreshTasks,
  useTasks,
  useUndoUpdate,
  useUnlinkedPullRequests,
} from '@/features/task/hooks';
import { useCurrentProject, useTeamMembers } from '@/features/team/hooks';
import { getErrorMessage, isApiError } from '@/lib/apiError';
import { scrollPageTop } from '@/lib/scrollPageTop';
import { usePageSize } from '@/lib/usePageSize';

import type { TaskMemberOption } from '@/components/task/TaskCreatePanel';
import type { TaskFilterValues } from '@/components/task/taskLabels';
import type { TaskPeriodFilter as TaskPeriodValue } from '@/components/task/taskPeriod';
import type {
  TaskCreateRequest,
  TaskListChild,
  TaskListItem,
  TaskListParams,
  TaskRequirement,
  TaskStatus,
} from '@/features/task/types';
import type { Job } from '@/types/code';
import type { ReactNode } from 'react';

// 갱신안을 적용하고 돌아왔을 때 (10m). undoUntil까지 실행 취소 가능
export interface TaskListLocationState {
  applied?: { batchId: number; count: number; undoUntil: string };
}

const UNDO_MS = 5000;

const UNDO_ERROR_MESSAGES = {
  TASK_409_UNDO_EXPIRED: '되돌릴 수 있는 시간이 지났어요.',
};

const EMPTY_BOX =
  'flex flex-col items-center gap-4 rounded-xl bg-subtle px-6 py-12 leading-normal';

const GENERATE_ERROR_MESSAGES = {
  TASK_409_NO_DOCUMENT:
    '분석이 끝난 기획서가 없어요. 기획서 분석이 끝난 뒤에 만들 수 있어요.',
};

const countBy = <K extends string>(keys: K[], items: { key: K }[]) =>
  Object.fromEntries(
    keys.map((key) => [key, items.filter((item) => item.key === key).length]),
  ) as Record<K, number>;

// 필터 값을 TSK-02 조건으로. 다 골랐으면 보내지 않음 (서버는 비우면 전체)
const toListParams = (
  scope: 'ALL' | 'MINE',
  filters: TaskFilterValues,
): TaskListParams => ({
  mine: scope === 'MINE',
  roles: filters.roles.length === TASK_ROLES.length ? undefined : filters.roles,
  statuses: filters.isBlockedOnly
    ? ['BLOCKED']
    : filters.statuses.length === TASK_STATUSES.length
      ? undefined
      : filters.statuses,
});

const SCOPE_LABEL = { ALL: '전체', MINE: '내 태스크' } as const;

// 번호 검색어: "T-1" · "t01" · "T-01-2"(세부) · "R-7". 숫자 앞 0은 무시
const SEARCH_LABEL = /^([tr])-?0*(\d{1,9})(?:-0*(\d{1,9}))?$/;
// 화면 라벨: "T-01" · "T-01-2" · "R-07"
const LABEL_PARTS = /^[TR]-(\d+)(?:-(\d+))?$/i;

// 라벨 번호가 검색 번호와 정확히 같은지 (TC-25: R-1은 R-01만, R-10~19는 아님)
const isSameNumber = (label: string, no: number, subNo: number | undefined) => {
  const parts = LABEL_PARTS.exec(label);
  if (!parts || Number(parts[1]) !== no) return false;
  return subNo === undefined || Number(parts[2]) === subNo;
};

// 검색: 제목 · T-번호 · 연결된 R-번호 (대소문자 무시). 세부 태스크가 맞으면 상위째로 보임
// 번호처럼 생긴 검색어는 그 번호와 정확히 같을 때만 (요구사항 · 이슈 검색과 같은 기준)
const matchesTaskSearch = (
  task: TaskListItem,
  requirement: TaskRequirement | null,
  keyword: string,
) => {
  const label = SEARCH_LABEL.exec(keyword);
  if (label) {
    const no = Number(label[2]);
    const subNo = label[3] === undefined ? undefined : Number(label[3]);
    if (label[1] === 'r') {
      return requirement !== null && isSameNumber(requirement.label, no, subNo);
    }
    return [task, ...task.children].some((item) =>
      isSameNumber(item.label, no, subNo),
    );
  }
  return (
    [task, ...task.children].some((item) =>
      [item.title, item.label].some((text) =>
        text.toLowerCase().includes(keyword),
      ),
    ) ||
    (requirement?.label.toLowerCase().includes(keyword) ?? false)
  );
};

const heading = (
  <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
    태스크
  </h1>
);

const Message = ({ children }: { children: ReactNode }) => (
  <div className="flex flex-col gap-6">
    <PageTop>{heading}</PageTop>
    <div className={EMPTY_BOX}>{children}</div>
  </div>
);

// 10 태스크 목록: 빈 상태 (10a · 10b), 갱신 배너 (10c), 필터 (10d · 10e),
// 번호 없는 PR (10f), 태스크 추가 (10g ~ 10i), 갱신안 적용 뒤 (10m). 개발 직무 전용 (메뉴에서 나뉨)
// 프로젝트를 바꾸면 필터 · 진행 상태를 처음부터 (key로 새로 그림)
const TaskListPage = () => {
  const { projectsQuery, project } = useCurrentProject();
  const { team } = useMember();
  const navigate = useNavigate();

  if (projectsQuery.isPending) return null;
  if (projectsQuery.isError) {
    return (
      <Message>
        <p className="text-sm text-fg-sub">
          {getErrorMessage(projectsQuery.error)}
        </p>
        <Button variant="outline" onClick={() => void projectsQuery.refetch()}>
          다시 시도
        </Button>
      </Message>
    );
  }
  // 프로젝트가 없거나 기획서 없이 만든 프로젝트 (10a)
  if (!project?.latestVersion) {
    return (
      <Message>
        <p className="text-base font-semibold">아직 기획서가 없어요</p>
        {/* 올릴 수 있는 사람(관리자 + 기획)에게만 버튼, 그 외는 안내 */}
        {canUploadDocument(team) ? (
          <Button onClick={() => navigate(documentUploadPath(project))}>
            기획서 올리기
          </Button>
        ) : (
          <p className="text-[13px] text-fg-sub">
            관리자가 기획서를 올리면 시작할 수 있어요
          </p>
        )}
      </Message>
    );
  }
  return (
    <TaskListContent key={project.projectId} projectId={project.projectId} />
  );
};

const TaskListContent = ({ projectId }: { projectId: number }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const { me, team } = useMember();

  const [scope, setScope] = useState<'ALL' | 'MINE'>('ALL');
  const [filters, setFilters] =
    useState<TaskFilterValues>(DEFAULT_TASK_FILTERS);
  // 태스크 추가를 누른 곳 (요구사항 줄이면 그 요구사항)
  const [createTarget, setCreateTarget] = useState<{
    requirementId: number | null;
  } | null>(null);
  const [highlightId, setHighlightId] = useState<number>();
  // 화면에서 자르는 페이지 (TSK-02는 전체를 줌). 상위 태스크 기준, 하위는 부모를 따라감
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = usePageSize('tasks');
  // 새로 만든 태스크가 있는 쪽으로 한 번만 옮기려고 기억
  const [pagedHighlightId, setPagedHighlightId] = useState<number>();
  // 보기 · 필터를 바꾸면 1쪽부터, 본문 맨 위로
  const changeScope = (next: 'ALL' | 'MINE') => {
    setScope(next);
    setPage(1);
    scrollPageTop();
  };
  const changeFilters = (next: TaskFilterValues) => {
    setFilters(next);
    setPage(1);
    scrollPageTop();
  };
  // 기간은 TSK-02가 전체를 주니 화면에서 거름 (상위 태스크 기간 기준, 하위는 부모를 따라감)
  const [today] = useState(todayInSeoul);
  const [period, setPeriod] = useState<TaskPeriodValue>(DEFAULT_TASK_PERIOD);
  const changePeriod = (next: TaskPeriodValue) => {
    setPeriod(next);
    setPage(1);
    scrollPageTop();
  };
  // 검색도 TSK-02가 전체를 주니 화면에서 거름 (요청이 없어 바로 반영)
  const [query, setQuery] = useState('');
  const keyword = query.trim().toLowerCase();
  const changeQuery = (next: string) => {
    setQuery(next);
    setPage(1);
  };
  // TODO: #54 번호 없는 PR 목록(TSK-15) · 직접 연결(TSK-16) 연결

  // AI 첫 태스크: 시작하며 받은 작업 · 이미 만드는 중이라 jobId를 모를 때 목록으로 기다림
  const [jobId, setJobId] = useState<number>();
  const [isWaiting, setIsWaiting] = useState(false);

  // 전체 목록: 개수 · 요구사항 · 상위 태스크 고르기에 씀. 조건이 없으면 표도 이 목록
  const allQuery = useTasks(projectId, { mine: false }, { isWaiting });
  const params = toListParams(scope, filters);
  const isDefaultView = !params.mine && !params.roles && !params.statuses;
  // 하나도 안 고른 필터가 있으면 서버에 묻지 않고 빈 결과
  const isNothingPicked =
    filters.roles.length === 0 ||
    (!filters.isBlockedOnly && filters.statuses.length === 0);
  const filteredQuery = useTasks(projectId, params, {
    isEnabled: !isDefaultView && !isNothingPicked,
  });
  const isGenerated = allQuery.data?.generated ?? false;
  const pendingQuery = usePendingUpdates(projectId, isGenerated);
  // 태스크 추가의 담당 고르기 (개발 직무 멤버만)
  const membersQuery = useTeamMembers(team.teamId);

  const generate = useGenerateTasks(projectId);
  const aiJob = useAiJob(jobId).data;
  const refreshTasks = useRefreshTasks(projectId);
  const createTask = useCreateTask(projectId);
  // 번호 없는 PR이 있을 때만 목록을 받음 (GitHub 연결 전이면 0개)
  const unlinkedQuery = useUnlinkedPullRequests(
    projectId,
    (allQuery.data?.unlinkedPrCount ?? 0) > 0,
  );
  const linkPullRequest = useLinkPullRequest(projectId);
  const undoUpdate = useUndoUpdate(projectId);

  // AI 작업이 끝나면 목록을 다시 불러옴. 실패하면 다시 시도 버튼
  const jobStatus = aiJob?.jobId === jobId ? aiJob?.status : undefined;
  useEffect(() => {
    if (jobStatus === 'DONE') {
      void refreshTasks().then(() => setJobId(undefined));
    }
    // refreshTasks는 그릴 때마다 새로 만들어짐
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jobStatus]);
  const failedJobId = jobStatus === 'FAILED' ? jobId : undefined;
  const isGenerating =
    generate.isPending ||
    (jobId !== undefined && jobStatus !== 'FAILED') ||
    (isWaiting && !isGenerated);

  // 갱신안을 적용하고 들어오면 실행 취소 토스트를 한 번 띄움. 알림은 5초 뒤에 나감
  useEffect(() => {
    const state = location.state as TaskListLocationState | null;
    if (!state?.applied) return;
    const { batchId, count, undoUntil } = state.applied;
    navigate(location.pathname, { replace: true, state: null });
    const left = Date.parse(undoUntil) - Date.now();
    const duration = Number.isNaN(left) ? UNDO_MS : Math.min(UNDO_MS, left);
    if (duration <= 0) {
      showToast({ message: `갱신안 ${count}개를 적용했어요` });
      return;
    }
    showToast({
      message: `갱신안 ${count}개를 적용했어요. 5초 뒤 담당자에게 알려요.`,
      duration,
      action: {
        label: '실행 취소',
        onClick: () =>
          undoUpdate.mutate(batchId, {
            onSuccess: () => showToast({ message: '갱신안 적용을 취소했어요' }),
            onError: (error) =>
              showToast({
                type: 'error',
                message: getErrorMessage(error, UNDO_ERROR_MESSAGES),
              }),
          }),
      },
    });
    // 들어올 때 한 번만
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startGenerate = () =>
    generate.mutate(failedJobId, {
      onSuccess: (job) => setJobId(job.jobId),
      onError: (error) => {
        // 다른 팀원이 이미 만드는 중이면 목록이 생길 때까지 기다림
        if (isApiError(error, 'AI_409_ALREADY_RUNNING')) {
          setIsWaiting(true);
          return;
        }
        if (isApiError(error, 'TASK_409_ALREADY_GENERATED')) {
          void refreshTasks();
          return;
        }
        showToast({
          type: 'error',
          message: getErrorMessage(error, GENERATE_ERROR_MESSAGES),
        });
      },
    });

  if (allQuery.isPending) return null;
  if (allQuery.isError) {
    return (
      <Message>
        <p className="text-sm text-fg-sub">{getErrorMessage(allQuery.error)}</p>
        <Button variant="outline" onClick={() => void allQuery.refetch()}>
          다시 시도
        </Button>
      </Message>
    );
  }

  if (!isGenerated) {
    return (
      <Message>
        {failedJobId !== undefined && !generate.isPending ? (
          <>
            <p className="text-base font-semibold">태스크를 만들지 못했어요</p>
            <Button onClick={startGenerate}>다시 시도</Button>
          </>
        ) : (
          <>
            <p className="text-base font-semibold">아직 태스크가 없어요</p>
            <Button isLoading={isGenerating} onClick={startGenerate}>
              {isGenerating ? '태스크 만드는 중…' : '태스크 만들기'}
            </Button>
          </>
        )}
      </Message>
    );
  }

  const allGroups = allQuery.data.groups;
  const serverGroups = isNothingPicked
    ? []
    : isDefaultView
      ? allGroups
      : (filteredQuery.data?.groups ?? []);
  // 기간에 맞는 상위 태스크만 남기고, 남은 태스크가 없는 요구사항 묶음은 뺌
  const periodGroups =
    period.kind === 'ALL'
      ? serverGroups
      : serverGroups.flatMap((group) => {
          const tasks = group.tasks.filter((task) =>
            matchesTaskPeriod(task, period, today),
          );
          return tasks.length > 0 ? [{ ...group, tasks }] : [];
        });
  // 검색어에 맞는 상위 태스크만 (담당 · 필터 · 기간을 거친 뒤)
  const groups = keyword
    ? periodGroups.flatMap((group) => {
        const tasks = group.tasks.filter((task) =>
          matchesTaskSearch(task, group.requirement, keyword),
        );
        return tasks.length > 0 ? [{ ...group, tasks }] : [];
      })
    : periodGroups;
  const isFiltered = !isDefaultView || isNothingPicked || period.kind !== 'ALL';
  // 필터로는 남았는데 검색어 때문에 비면 검색 결과 없음
  const isSearchEmpty = keyword !== '' && periodGroups.length > 0;
  // 지금 쪽에 보일 상위 태스크 범위. 요구사항 머리글은 이 쪽에 걸친 그룹만
  const topCount = groups.reduce((sum, group) => sum + group.tasks.length, 0);
  const totalPages = Math.max(1, Math.ceil(topCount / pageSize));
  // 마지막 쪽이 비면(필터 · 삭제) 남은 마지막 쪽으로
  if (page > totalPages) setPage(totalPages);
  const shownPage = Math.min(page, totalPages);
  const topOrder = groups.flatMap((group) => group.tasks);
  // 새로 만든 태스크(하위면 그 부모)가 다른 쪽에 있으면 그 쪽으로
  if (highlightId !== undefined && highlightId !== pagedHighlightId) {
    const index = topOrder.findIndex(
      (task) =>
        task.taskId === highlightId ||
        task.children.some((child) => child.taskId === highlightId),
    );
    if (index >= 0) {
      setPagedHighlightId(highlightId);
      setPage(Math.floor(index / pageSize) + 1);
    }
  }
  const pageStart = (shownPage - 1) * pageSize;
  // 그룹마다 앞 그룹까지의 상위 태스크 수 → 그룹 안 순번과 더해 전체 순번
  const groupOffsets = groups.map((_, index) =>
    groups.slice(0, index).reduce((sum, group) => sum + group.tasks.length, 0),
  );
  const pageGroups = groups.flatMap((group, groupIndex) => {
    const tasks = group.tasks.filter((_, index) => {
      const order = groupOffsets[groupIndex] + index;
      return order >= pageStart && order < pageStart + pageSize;
    });
    return tasks.length > 0 ? [{ ...group, tasks }] : [];
  });
  const topTasks = allGroups.flatMap((group) =>
    group.tasks.map((task) => ({
      ...task,
      requirementId: group.requirement?.requirementId ?? null,
    })),
  );
  // 세부 태스크는 목록에 담당 직무가 없어 역할 개수는 상위 태스크만 셈
  const allTasks = topTasks.flatMap((task): TaskListChild[] => [
    task,
    ...task.children,
  ]);
  const requirements = allGroups.flatMap((group) =>
    group.requirement ? [group.requirement] : [],
  );
  // 할 일 · 진행 중 태스크가 막혀 있으면 그 요구사항에 결정 대기 이슈가 있음
  const blockedRequirementIds = topTasks
    .filter((task) => task.blocked && task.requirementId !== null)
    .map((task) => task.requirementId as number);
  const members: TaskMemberOption[] = (membersQuery.data ?? []).flatMap(
    (member) => {
      const jobs = member.jobs.filter((job) => TASK_ROLES.includes(job));
      return jobs.length > 0
        ? [{ userId: member.userId, name: member.name, jobs }]
        : [];
    },
  );
  const pending = pendingQuery.data;

  const handleCreate = (request: TaskCreateRequest) =>
    createTask.mutate(request, {
      onSuccess: ({ taskId, label }) => {
        setCreateTarget(null);
        setHighlightId(taskId);
        showToast({
          message: `${label} 태스크를 만들었어요`,
          action: {
            label: '보기',
            onClick: () => navigate(`/tasks/${taskId}`),
          },
        });
      },
      onError: showApiError,
    });

  const openUpdate = (batchId: number) =>
    navigate(`/tasks/updates?batchId=${batchId}`);

  return (
    <div className="flex flex-col gap-6">
      <PageTop gap={6}>
        <div className="flex items-center justify-between gap-4">
          {heading}
          <CreateButton
            onClick={() => setCreateTarget({ requirementId: null })}
          >
            태스크 추가
          </CreateButton>
        </div>

        {pending?.pending && (
          <div className="flex items-center gap-4 rounded-xl bg-warning-soft px-4 py-3.5 leading-normal">
            <div className="flex flex-1 flex-col gap-2">
              <p className="text-sm font-semibold text-warning">
                {pending.pending.version}에서 요구사항이 바뀌어 태스크 갱신안이
                생겼어요
              </p>
              <p className="flex gap-1.5 text-xs font-medium">
                <span className="rounded bg-success-soft px-2 py-0.5 text-success">
                  + 추가 {pending.pending.counts.add}
                </span>
                <span className="rounded bg-primary-soft px-2 py-0.5 text-primary">
                  수정 {pending.pending.counts.modify}
                </span>
                <span className="rounded bg-danger-soft px-2 py-0.5 text-danger">
                  삭제 {pending.pending.counts.delete}
                </span>
              </p>
            </div>
            <Button
              variant="warning"
              onClick={() =>
                pending.pending && openUpdate(pending.pending.batchId)
              }
            >
              갱신안 보기
            </Button>
          </div>
        )}

        {!pending?.pending && pending?.generating && (
          <p className="rounded-xl bg-subtle px-4 py-3 text-[13px] leading-normal font-medium text-fg-sub">
            요구사항이 바뀌어 태스크 갱신안을 만들고 있어요
          </p>
        )}

        {!pending?.pending &&
          pending?.skipped.batchId != null &&
          pending.skipped.count > 0 && (
            <div className="flex items-center gap-4 rounded-xl bg-subtle py-2 pr-2 pl-4 text-[13px] leading-normal font-medium">
              <p className="flex-1">
                뺀 갱신안이 {pending.skipped.count}개 있어요
              </p>
              <Button
                variant="secondary"
                size="sm"
                onClick={() =>
                  pending.skipped.batchId != null &&
                  openUpdate(pending.skipped.batchId)
                }
              >
                보기
              </Button>
            </div>
          )}

        <div className="flex flex-wrap items-center gap-2">
          {/* 담당 · 기간 · 역할 · 상태 → 빈 칸 → 개수 (모두 같은 필터 칩) */}
          <Dropdown
            triggerLabel={`담당, 현재 ${SCOPE_LABEL[scope]}`}
            triggerClassName={filterChipClass(scope !== 'ALL')}
            trigger={
              <>
                담당: {SCOPE_LABEL[scope]}
                <ArrowDownIcon size={12} />
              </>
            }
          >
            {(['ALL', 'MINE'] as const).map((value) => (
              <DropdownItem
                key={value}
                isSelected={scope === value}
                onClick={() => {
                  if (value !== scope) changeScope(value);
                }}
              >
                {SCOPE_LABEL[value]}
              </DropdownItem>
            ))}
          </Dropdown>
          <TaskPeriodFilter
            value={period}
            today={today}
            onChange={changePeriod}
          />
          <TaskFilters
            values={filters}
            counts={{
              roles: countBy<Job>(
                TASK_ROLES,
                topTasks.flatMap((task) =>
                  task.role ? [{ key: task.role }] : [],
                ),
              ),
              statuses: countBy<TaskStatus>(
                TASK_STATUSES,
                allTasks.map((task) => ({ key: task.status })),
              ),
              blocked: topTasks.filter((task) => task.blocked).length,
            }}
            onChange={changeFilters}
          />
          {allQuery.data.unlinkedPrCount > 0 &&
            (unlinkedQuery.data ?? []).length > 0 && (
              <UnlinkedPrPopover
                pullRequests={unlinkedQuery.data ?? []}
                tasks={allTasks}
                onLink={(pr, task) =>
                  linkPullRequest.mutate(
                    { taskId: task.taskId, prId: pr.prId, link: true },
                    {
                      onSuccess: () =>
                        showToast({
                          message: `PR #${pr.number}을 ${task.label}에 연결했어요`,
                        }),
                      onError: showApiError,
                    },
                  )
                }
              />
            )}
          {/* 필터 다음 검색 (남는 폭을 채움, 좁으면 줄바꿈) */}
          <input
            type="search"
            aria-label="태스크 검색"
            placeholder="제목, T-번호, R-번호 검색"
            value={query}
            onChange={(event) => changeQuery(event.target.value)}
            className="h-10 min-w-[240px] flex-1 rounded-[10px] border border-input-border bg-surface px-3 text-[13px] leading-normal outline-none placeholder:text-fg-sub focus:border-primary"
          />
          {/* 한 쪽 개수: 필터 줄 오른쪽 끝 */}
          <PageSizeSelect
            value={pageSize}
            onChange={(size) => {
              setPageSize(size);
              setPage(1);
              scrollPageTop();
            }}
          />
        </div>
      </PageTop>

      <TaskTable
        groups={pageGroups}
        highlightId={highlightId}
        onSelect={(id) => navigate(`/tasks/${id}`)}
        onAddToRequirement={(requirementId) =>
          setCreateTarget({ requirementId })
        }
        empty={
          filteredQuery.isError ? (
            <div className="flex flex-col items-center gap-3 py-16 leading-normal">
              <p className="text-sm text-fg-sub">
                {getErrorMessage(filteredQuery.error)}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void filteredQuery.refetch()}
              >
                다시 시도
              </Button>
            </div>
          ) : isSearchEmpty ? (
            <div className="flex flex-col items-center gap-3 py-16 leading-normal">
              <p className="text-sm font-semibold">
                &apos;{query.trim()}&apos;에 맞는 태스크가 없어요
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  changeQuery('');
                  scrollPageTop();
                }}
              >
                검색 지우기
              </Button>
            </div>
          ) : isFiltered ? (
            filteredQuery.isFetching ? null : (
              <div className="flex flex-col items-center gap-3 py-16 leading-normal">
                <p className="text-sm font-semibold">
                  고른 조건에 맞는 태스크가 없어요
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    changeScope('ALL');
                    changeFilters(DEFAULT_TASK_FILTERS);
                    changePeriod(DEFAULT_TASK_PERIOD);
                  }}
                >
                  필터 초기화
                </Button>
              </div>
            )
          ) : (
            <p className="py-16 text-center text-sm leading-normal font-semibold">
              아직 태스크가 없어요
            </p>
          )
        }
      />
      <Pagination
        page={shownPage}
        totalPages={totalPages}
        onChange={(nextPage) => {
          setPage(nextPage);
          scrollPageTop();
        }}
        className="justify-center"
      />

      {createTarget !== null && !membersQuery.isPending && (
        <TaskCreatePanel
          initialRequirementId={createTarget.requirementId}
          requirements={requirements}
          blockedRequirementIds={blockedRequirementIds}
          parentOptions={topTasks}
          members={members}
          defaultAssigneeId={me.id}
          isSaving={createTask.isPending}
          onClose={() => setCreateTarget(null)}
          onCreate={handleCreate}
        />
      )}
    </div>
  );
};

export default TaskListPage;
