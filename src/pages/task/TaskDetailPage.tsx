import { useState } from 'react';
import { Link, useParams } from 'react-router';

import GithubConnectDialog from '@/components/task/GithubConnectDialog';
import PullRequestList from '@/components/task/PullRequestList';
import TaskInfoPanel from '@/components/task/TaskInfoPanel';
import {
  TASK_ROLES,
  TASK_STATUS,
  TASK_STATUSES,
} from '@/components/task/taskLabels';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Button from '@/components/ui/Button';
import Dropdown from '@/components/ui/Dropdown';
import DropdownItem from '@/components/ui/DropdownItem';
import StatusDot from '@/components/ui/StatusDot';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import PageTop from '@/components/layout/PageTop';
import { useMember } from '@/features/auth/member';
import {
  useConnectGithub,
  useLinkPullRequest,
  useTask,
  useTasks,
  useUpdateTask,
} from '@/features/task/hooks';
import { useCurrentProject, useTeamMembers } from '@/features/team/hooks';

import type { TaskMemberOption } from '@/components/task/TaskCreatePanel';
import BackLink from '@/components/ui/BackLink';
import { META_LABEL, META_TRIGGER } from '@/components/ui/metaField';
import { SECTION_HEAD } from '@/components/issue/issueLabels';
import type {
  GithubConnectRequest,
  TaskPatchRequest,
  TaskPullRequest,
  TaskStatus,
} from '@/features/task/types';

// 11a 태스크 상세 · 11b 상태 바꾸기 · 11d 세부 작업 · 11e GitHub 연결 전
const TaskDetailPage = () => {
  const taskId = Number(useParams().taskId);
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const { team } = useMember();
  const { project } = useCurrentProject();
  const projectId = project?.projectId;
  const taskQuery = useTask(taskId);
  const listQuery = useTasks(
    projectId ?? 0,
    { mine: false },
    { isEnabled: projectId !== undefined },
  );
  const membersQuery = useTeamMembers(team.teamId);
  const updateTask = useUpdateTask(projectId, taskId);
  const linkPullRequest = useLinkPullRequest(projectId);
  const connectGithub = useConnectGithub(projectId ?? 0);
  const [isConnectOpen, setIsConnectOpen] = useState(false);

  const task = taskQuery.data;
  if (taskQuery.isPending) return null;
  if (!task) {
    return (
      <div className="flex flex-col items-start gap-3 py-16 leading-normal">
        <p className="text-sm font-semibold">
          {taskQuery.isError
            ? '태스크를 불러오지 못했어요'
            : '태스크를 찾을 수 없어요'}
        </p>
        <Link to="/tasks" className="text-[13px] font-medium text-primary">
          태스크 목록으로
        </Link>
      </div>
    );
  }

  const { connected: isGithubConnected, branch, pullRequests } = task.github;
  const hasPullRequest = pullRequests.length > 0;
  // 상위 태스크로 고를 수 있는 건 맨 위 태스크만 (세부 작업은 한 단계까지)
  const groups = listQuery.data?.groups ?? [];
  const parentOptions = groups.flatMap((group) =>
    group.tasks.map(({ taskId: id, label, title }) => ({
      taskId: id,
      label,
      title,
    })),
  );
  const members: TaskMemberOption[] = (membersQuery.data ?? []).flatMap(
    (member) => {
      const jobs = member.jobs.filter((job) => TASK_ROLES.includes(job));
      return jobs.length > 0
        ? [{ userId: member.userId, name: member.name, jobs }]
        : [];
    },
  );

  const save = (request: TaskPatchRequest) =>
    updateTask.mutateAsync(request).catch((error: unknown) => {
      showApiError(error);
      throw error;
    });

  // GitHub를 연결하지 않았으면 언제든 완료. 연결했으면 PR이 1개 이상이고 모두 머지돼야 완료 (서버가 canComplete로 알려 줌)
  const canComplete =
    !isGithubConnected || (hasPullRequest && task.canComplete);

  const changeStatus = (status: TaskStatus) => {
    if (status === task.status) return;
    if (status === 'DONE' && !canComplete) {
      showToast({
        type: 'error',
        message: hasPullRequest
          ? '연결된 PR이 모두 머지되어야 완료할 수 있어요'
          : 'PR을 만들어 머지하면 완료할 수 있어요',
      });
      return;
    }
    save({ status }).then(
      () => {
        if (status === 'DONE')
          showToast({ message: `${task.label}을 완료했어요` });
      },
      () => undefined,
    );
  };

  const handleSave = (request: TaskPatchRequest) =>
    save(request).then(() =>
      showToast({
        message:
          request.assigneeId !== undefined
            ? `담당자를 ${
                members.find((item) => item.userId === request.assigneeId)
                  ?.name ?? ''
              } 님으로 바꾸고 알렸어요`
            : '정보를 저장했어요',
      }),
    );

  const unlink = (pr: TaskPullRequest) =>
    linkPullRequest.mutate(
      { taskId: task.taskId, prId: pr.prId, link: false },
      {
        onSuccess: () =>
          showToast({ message: `PR #${pr.number} 연결을 끊었어요` }),
        onError: showApiError,
      },
    );

  const connect = (request: GithubConnectRequest) =>
    connectGithub.mutate(request, {
      onSuccess: () => {
        setIsConnectOpen(false);
        showToast({
          message: `${request.owner}/${request.name} 저장소를 연결했어요`,
        });
      },
      onError: showApiError,
    });

  const copyBranch = async () => {
    if (!branch) return;
    try {
      await navigator.clipboard.writeText(branch);
      showToast({ message: '브랜치 이름을 복사했어요' });
    } catch {
      showToast({ type: 'error', message: '복사하지 못했어요' });
    }
  };

  // 브랜치가 아직 없으면(연결 PR 없음) 태스크 번호로 브랜치 이름을 안내
  const branchName = branch ?? `feature/${task.label}`;

  return (
    // 오른쪽 패널을 화면 끝까지 붙이려고 레이아웃 여백을 상쇄
    <div className="-mx-8 -my-10 flex min-h-[calc(100vh-3.5rem)]">
      <div className="flex min-w-0 flex-1 flex-col gap-6 px-8 py-8 [--page-top:2rem]">
        <PageTop gap={6}>
          <BackLink to="/tasks">태스크</BackLink>

          <div className="flex flex-col gap-1.5">
            <span className="font-mono text-xs leading-normal text-fg-muted">
              {task.label}
            </span>
            <h1 className="text-[26px] leading-[1.35] font-semibold tracking-[-0.02em]">
              {task.title}
            </h1>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-2 text-sm leading-normal">
              <Dropdown
                triggerLabel={`상태, 현재 ${TASK_STATUS[task.status].label}`}
                triggerClassName={META_TRIGGER}
                trigger={
                  <>
                    <span className={META_LABEL}>상태</span>
                    <StatusDot
                      color={TASK_STATUS[task.status].color}
                      label={TASK_STATUS[task.status].label}
                    />
                    <span className="text-fg-muted">
                      <ArrowDownIcon size={10} />
                    </span>
                  </>
                }
              >
                {TASK_STATUSES.map((status) => (
                  <DropdownItem
                    key={status}
                    isSelected={status === task.status}
                    onClick={() => changeStatus(status)}
                    className="min-w-[160px]"
                  >
                    <StatusDot
                      color={TASK_STATUS[status].color}
                      label={TASK_STATUS[status].label}
                    />
                    {status === task.status && (
                      <span aria-hidden="true" className="ml-auto text-primary">
                        ✓
                      </span>
                    )}
                  </DropdownItem>
                ))}
              </Dropdown>
              {task.changedByDecision && (
                <span className="ml-2 text-[13px]">
                  <StatusDot color="yellow" label="결정으로 변경됨" />
                </span>
              )}
              {task.blocked && (
                <span className="ml-2 text-[13px]">
                  <StatusDot color="orange" label="막힘" />
                </span>
              )}
            </div>
          </div>
        </PageTop>

        {(task.requirement || task.decision) && (
          <section className="flex flex-col gap-3">
            <h2 className={SECTION_HEAD}>연결 요구사항·결정</h2>
            <dl className="flex flex-col gap-2 rounded-xl bg-subtle px-4 py-3.5 text-[13px] leading-normal">
              {task.requirement && (
                <div className="flex items-center gap-3">
                  <dt className="w-[60px] shrink-0 text-fg-sub">요구사항</dt>
                  <dd className="flex items-center gap-2">
                    <span className="rounded bg-primary-soft px-1.5 font-mono text-xs text-primary">
                      {task.requirement.label}
                    </span>
                    {task.requirement.text}
                  </dd>
                </div>
              )}
              {task.decision && (
                <div className="flex items-center gap-3">
                  <dt className="w-[60px] shrink-0 text-fg-sub">결정</dt>
                  <dd className="flex items-center gap-2">
                    <span className="rounded bg-conflict-soft px-1.5 font-mono text-xs text-conflict">
                      {task.decision.label}
                    </span>
                    {task.decision.title}
                  </dd>
                </div>
              )}
            </dl>
          </section>
        )}

        <section className="flex flex-col gap-3">
          {isGithubConnected ? (
            <>
              <div className="flex items-center justify-between gap-3">
                <h2 className={SECTION_HEAD}>
                  GitHub · PR{' '}
                  <span className="font-normal text-fg-muted">
                    {pullRequests.length}
                  </span>
                </h2>
                {/* PR이 없으면 브랜치는 아래 안내 상자에 크게 보여 줌 */}
                {hasPullRequest && branch && (
                  <p className="flex items-center gap-2 text-xs leading-normal">
                    <span className="text-fg-muted">브랜치</span>
                    <span className="font-mono">{branch}</span>
                    <button
                      type="button"
                      aria-label="브랜치 이름 복사"
                      onClick={copyBranch}
                      className="cursor-pointer text-fg-sub hover:text-fg"
                    >
                      <span aria-hidden="true">⧉</span>
                    </button>
                  </p>
                )}
              </div>
              {hasPullRequest ? (
                <PullRequestList
                  pullRequests={pullRequests}
                  onUnlink={unlink}
                />
              ) : (
                // 연결된 PR이 없으면 브랜치에서 PR을 만들도록 크게 안내 (11a 정책)
                <div className="flex flex-col items-center gap-2 rounded-xl bg-subtle px-6 py-10 text-center leading-normal">
                  <p className="text-sm font-semibold">
                    아직 연결된 PR이 없어요
                  </p>
                  <p className="text-[13px] text-fg-sub">
                    이 태스크에 연결하려면 PR 제목이나 브랜치에 {task.label}을
                    넣어 주세요.
                  </p>
                  <p className="mt-2 flex items-center gap-2 rounded-lg bg-surface px-3 py-2 text-xs">
                    <span className="font-mono">{branchName}</span>
                    <button
                      type="button"
                      aria-label="브랜치 이름 복사"
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(branchName);
                          showToast({ message: '브랜치 이름을 복사했어요' });
                        } catch {
                          showToast({
                            type: 'error',
                            message: '복사하지 못했어요',
                          });
                        }
                      }}
                      className="cursor-pointer text-fg-sub hover:text-fg"
                    >
                      <span aria-hidden="true">⧉</span>
                    </button>
                  </p>
                </div>
              )}
            </>
          ) : (
            <>
              <h2 className={SECTION_HEAD}>GitHub</h2>
              <div className="flex flex-col items-center gap-4 rounded-xl bg-subtle px-6 py-10 leading-normal">
                <p className="text-sm font-semibold">
                  GitHub가 아직 연결되지 않았어요
                </p>
                <Button onClick={() => setIsConnectOpen(true)}>
                  GitHub 연결하기
                </Button>
              </div>
            </>
          )}
        </section>

        <div className="mt-auto flex items-center justify-end gap-3 pt-6">
          {!canComplete && (
            <p className="text-xs leading-normal text-fg-sub">
              {hasPullRequest
                ? '연결된 PR이 모두 머지되면 완료할 수 있어요'
                : 'PR을 만들어 머지하면 완료할 수 있어요'}
            </p>
          )}
          <Button
            size="lg"
            disabled={!canComplete || task.status === 'DONE'}
            isLoading={updateTask.isPending}
            onClick={() => changeStatus('DONE')}
          >
            완료
          </Button>
        </div>
      </div>

      <aside
        aria-label={`${task.label} 정보`}
        className="sticky top-14 h-[calc(100vh-3.5rem)] w-[340px] shrink-0 overflow-y-auto border-l border-line bg-surface p-5"
      >
        <TaskInfoPanel
          key={`${task.taskId}-${task.label}`}
          task={task}
          members={members}
          groups={groups}
          parentOptions={parentOptions}
          onSave={handleSave}
          isSaving={updateTask.isPending}
        />
      </aside>

      <GithubConnectDialog
        isOpen={isConnectOpen}
        isSubmitting={connectGithub.isPending}
        onClose={() => setIsConnectOpen(false)}
        onSubmit={connect}
      />
    </div>
  );
};

export default TaskDetailPage;
