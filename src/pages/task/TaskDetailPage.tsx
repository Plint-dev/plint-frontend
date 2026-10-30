import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import PullRequestList from '@/components/task/PullRequestList';
import TaskInfoPanel from '@/components/task/TaskInfoPanel';
import { TASK_STATUS, TASK_STATUSES } from '@/components/task/taskLabels';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Button from '@/components/ui/Button';
import Dropdown from '@/components/ui/Dropdown';
import DropdownItem from '@/components/ui/DropdownItem';
import StatusDot from '@/components/ui/StatusDot';
import useToast from '@/components/ui/useToast';
import {
  MOCK_GITHUB_CONNECTED,
  MOCK_TASK_STATE,
  getMockTaskDetail,
} from '@/mocks/task';

import type { TaskInfoValues } from '@/components/task/TaskInfoPanel';
import type { TaskStatus } from '@/mocks/task';

const SECTION_TITLE = 'text-[15px] leading-normal font-semibold';

// 11a 태스크 상세 · 11b 상태 바꾸기 · 11d 세부 작업 · 11e GitHub 연결 전
const TaskDetailPage = () => {
  const { taskId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  // TODO: 태스크 상세 API(TSK-04) 연결
  const [found] = useState(() => getMockTaskDetail(Number(taskId)));
  const [task, setTask] = useState(found?.task);
  const [detail, setDetail] = useState(found?.detail);

  if (!task || !detail) {
    return (
      <div className="flex flex-col items-start gap-3 py-16 leading-normal">
        <p className="text-sm font-semibold">태스크를 찾을 수 없어요</p>
        <Link to="/tasks" className="text-[13px] font-medium text-primary">
          태스크 목록으로
        </Link>
      </div>
    );
  }

  const parentOptions = MOCK_TASK_STATE.groups.flatMap((group) => group.tasks);
  const hasPullRequest = detail.pullRequests.length > 0;
  // GitHub를 연결하지 않았으면 언제든 완료. 연결했으면 PR이 1개 이상이고 모두 머지돼야 완료
  const canComplete =
    !MOCK_GITHUB_CONNECTED ||
    (hasPullRequest &&
      detail.pullRequests.every((pr) => pr.state === 'MERGED'));

  // TODO: 태스크 수정 API(TSK-05) 연결. DONE은 PR이 다 머지되지 않으면 409
  const changeStatus = (status: TaskStatus) => {
    if (status === 'DONE' && !canComplete) {
      showToast({
        type: 'error',
        message: hasPullRequest
          ? '연결된 PR이 모두 머지되어야 완료할 수 있어요'
          : 'PR을 만들어 머지하면 완료할 수 있어요',
      });
      return;
    }
    setTask({ ...task, status });
    if (status === 'DONE') showToast({ message: `${task.label}을 완료했어요` });
  };

  const handleSave = ({ assignee, role, period, parent }: TaskInfoValues) => {
    setTask({ ...task, assignee, role, period });
    setDetail({ ...detail, parent });
    showToast({
      message:
        assignee !== task.assignee
          ? `담당자를 ${assignee} 님으로 바꾸고 알렸어요`
          : '정보를 저장했어요',
    });
  };

  const copyBranch = async () => {
    try {
      await navigator.clipboard.writeText(detail.branch);
      showToast({ message: '브랜치 이름을 복사했어요' });
    } catch {
      showToast({ type: 'error', message: '복사하지 못했어요' });
    }
  };

  return (
    // 오른쪽 패널을 화면 끝까지 붙이려고 레이아웃 여백을 상쇄
    <div className="-mx-8 -my-10 flex min-h-[calc(100vh-3.5rem)]">
      <div className="flex min-w-0 flex-1 flex-col gap-6 px-8 py-8">
        <Link
          to="/tasks"
          className="w-fit text-[13px] leading-normal text-fg-sub hover:text-fg"
        >
          ← 태스크
        </Link>

        <div className="flex flex-col gap-4">
          <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
            {task.label} {task.title}
          </h1>
          <div className="flex items-center gap-3">
            <Dropdown
              triggerLabel={`상태, 현재 ${TASK_STATUS[task.status].label}`}
              triggerClassName="flex cursor-pointer items-center gap-1.5 rounded-md border border-transparent px-1.5 py-0.5 hover:border-border-strong aria-expanded:border-fg"
              trigger={
                <>
                  <StatusDot
                    color={TASK_STATUS[task.status].color}
                    label={TASK_STATUS[task.status].label}
                  />
                  <ArrowDownIcon size={10} className="text-fg-sub" />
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
            {detail.isChangedByDecision && (
              <StatusDot color="yellow" label="결정으로 변경됨" />
            )}
            {task.isBlocked && <StatusDot color="orange" label="막힘" />}
          </div>
        </div>

        {(detail.requirement || detail.decision) && (
          <section className="flex flex-col gap-3">
            <h2 className={SECTION_TITLE}>연결 요구사항·결정</h2>
            <dl className="flex flex-col gap-2 rounded-xl bg-subtle px-4 py-3.5 text-[13px] leading-normal">
              {detail.requirement && (
                <div className="flex items-center gap-3">
                  <dt className="w-[60px] shrink-0 text-fg-sub">요구사항</dt>
                  <dd className="flex items-center gap-2">
                    <span className="rounded bg-primary-soft px-1.5 font-mono text-xs text-primary">
                      {detail.requirement.label}
                    </span>
                    {detail.requirement.text}
                  </dd>
                </div>
              )}
              {detail.decision && (
                <div className="flex items-center gap-3">
                  <dt className="w-[60px] shrink-0 text-fg-sub">결정</dt>
                  <dd className="flex items-center gap-2">
                    <span className="rounded bg-conflict-soft px-1.5 font-mono text-xs text-conflict">
                      {detail.decision.label}
                    </span>
                    {detail.decision.title}
                  </dd>
                </div>
              )}
            </dl>
          </section>
        )}

        <section className="flex flex-col gap-3">
          {MOCK_GITHUB_CONNECTED ? (
            <>
              <div className="flex items-center justify-between gap-3">
                <h2 className={SECTION_TITLE}>
                  GitHub · PR{' '}
                  <span className="font-normal text-fg-muted">
                    {detail.pullRequests.length}
                  </span>
                </h2>
                {/* PR이 없으면 브랜치는 아래 안내 상자에 크게 보여 줌 */}
                {hasPullRequest && (
                  <p className="flex items-center gap-2 text-xs leading-normal">
                    <span className="text-fg-muted">브랜치</span>
                    <span className="font-mono">{detail.branch}</span>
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
                <PullRequestList pullRequests={detail.pullRequests} />
              ) : (
                // 연결된 PR이 없으면 브랜치에서 PR을 만들도록 크게 안내 (11a 정책)
                <div className="flex flex-col items-center gap-2 rounded-xl bg-subtle px-6 py-10 text-center leading-normal">
                  <p className="text-sm font-semibold">
                    아직 연결된 PR이 없어요
                  </p>
                  <p className="text-[13px] text-fg-sub">
                    이 태스크에 연결하려면 아래 브랜치에서 PR을 만들어 주세요.
                  </p>
                  <p className="mt-2 flex items-center gap-2 rounded-lg bg-surface px-3 py-2 text-xs">
                    <span className="font-mono">{detail.branch}</span>
                    <button
                      type="button"
                      aria-label="브랜치 이름 복사"
                      onClick={copyBranch}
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
              <h2 className={SECTION_TITLE}>GitHub</h2>
              <div className="flex flex-col items-center gap-4 rounded-xl bg-subtle px-6 py-10 leading-normal">
                <p className="text-sm font-semibold">
                  GitHub가 아직 연결되지 않았어요
                </p>
                <Button onClick={() => navigate('/settings')}>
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
          task={task}
          detail={detail}
          isGithubConnected={MOCK_GITHUB_CONNECTED}
          parentOptions={parentOptions}
          onSave={handleSave}
        />
      </aside>
    </div>
  );
};

export default TaskDetailPage;
