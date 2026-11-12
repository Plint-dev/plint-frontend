import { useState } from 'react';
import type { ReactNode } from 'react';

import { TASK_STATUS } from '@/components/task/taskLabels';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Select from '@/components/ui/Select';
import { JOB_LABEL } from '@/types/code';

import type { TaskMemberOption } from '@/components/task/TaskCreatePanel';
import type { TaskDetail, TaskPatchRequest } from '@/features/task/types';
import type { Job } from '@/types/code';

interface TaskInfoPanelProps {
  task: TaskDetail;
  // 담당으로 고를 수 있는 개발 직무 멤버
  members: TaskMemberOption[];
  // 상위 태스크로 고를 수 있는 태스크 (자기 자신 제외는 여기서)
  parentOptions: { taskId: number; label: string; title: string }[];
  // 바뀐 칸만 보냄. 실패하면 수정 모드 유지
  onSave: (request: TaskPatchRequest) => Promise<unknown>;
  isSaving: boolean;
}

// 2026-10-20 → 10/20
const toShort = (value: string) => {
  const [, month, day] = value.split('-').map(Number);
  return `${month}/${day}`;
};

const DATE_CLASS =
  'h-9 min-w-0 flex-1 rounded-lg border border-input-border bg-surface px-2 text-[13px] leading-normal outline-none focus:border-primary focus:ring-[0.5px] focus:ring-primary';

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex min-h-9 items-center gap-3 text-[13px] leading-normal">
    <dt className="w-[88px] shrink-0 text-fg-sub">{label}</dt>
    <dd className="min-w-0 flex-1">{children}</dd>
  </div>
);

// 11a 오른쪽 정보 · 11b 수정 · 11c 담당 바꾸기 확인 · 11d 세부 작업
const TaskInfoPanel = ({
  task,
  members,
  parentOptions,
  onSave,
  isSaving,
}: TaskInfoPanelProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [assigneeId, setAssigneeId] = useState(task.assignee?.userId ?? null);
  const [role, setRole] = useState<Job | null>(task.role);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [parentId, setParentId] = useState(task.parent?.taskId ?? null);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const member = members.find((item) => item.userId === assigneeId);
  const assigneeName = member?.name ?? task.assignee?.name ?? '';
  // 날짜를 지웠으면 저장 막기. 순서 에러는 두 날짜가 다 있을 때만
  const isPeriodEmpty = !startDate || !endDate;
  const isPeriodInvalid = !isPeriodEmpty && endDate < startDate;
  const { connected: isGithubConnected, pullRequests } = task.github;
  const mergedCount = pullRequests.filter((pr) => pr.state === 'MERGED').length;
  const commitCount = pullRequests.reduce(
    (sum, pr) => sum + pr.commits.length,
    0,
  );
  const doneChildren = task.children.filter(
    (child) => child.status === 'DONE',
  ).length;
  const period =
    task.startDate && task.endDate
      ? `${toShort(task.startDate)} ~ ${toShort(task.endDate)}`
      : null;

  const startEdit = () => {
    setAssigneeId(task.assignee?.userId ?? null);
    setRole(task.role);
    setStartDate(task.startDate ?? '');
    setEndDate(task.endDate ?? '');
    setParentId(task.parent?.taskId ?? null);
    setIsEditing(true);
  };

  // 바뀐 칸만 보냄. 성공하면 수정 모드를 닫고, 실패하면(토스트는 화면에서) 그대로 둠
  const save = () => {
    const request: TaskPatchRequest = {};
    if (assigneeId !== null && assigneeId !== task.assignee?.userId)
      request.assigneeId = assigneeId;
    if (role !== null && role !== task.role) request.role = role;
    if (startDate !== task.startDate || endDate !== task.endDate) {
      request.startDate = startDate;
      request.endDate = endDate;
    }
    if (parentId !== (task.parent?.taskId ?? null)) request.parentId = parentId;
    setIsConfirmOpen(false);
    if (Object.keys(request).length === 0) {
      setIsEditing(false);
      return;
    }
    onSave(request).then(
      () => setIsEditing(false),
      () => undefined,
    );
  };

  // 담당을 바꾸면 새 담당에게 알림이 가서 한 번 더 확인
  const requestSave = () => {
    if (assigneeId !== (task.assignee?.userId ?? null)) setIsConfirmOpen(true);
    else save();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] leading-normal font-semibold">정보</h2>
        {isEditing ? (
          <div className="flex gap-1.5">
            <Button
              variant="secondary"
              size="xs"
              onClick={() => setIsEditing(false)}
            >
              취소
            </Button>
            <Button
              size="xs"
              disabled={isPeriodEmpty || isPeriodInvalid}
              isLoading={isSaving}
              onClick={requestSave}
            >
              저장
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={startEdit}
            className="cursor-pointer text-xs leading-normal text-fg-sub hover:text-fg"
          >
            ✎ 수정
          </button>
        )}
      </div>

      <dl className="flex flex-col gap-1.5 border-b border-line pb-4">
        <Row label="담당">
          {isEditing ? (
            <Select
              variant="dialog"
              aria-label="담당"
              value={assigneeId === null ? '' : String(assigneeId)}
              options={[
                ...(assigneeId === null
                  ? [{ value: '', label: '고르기' }]
                  : []),
                ...members.map((item) => ({
                  value: String(item.userId),
                  label: item.name,
                })),
              ]}
              onChange={(event) => {
                const next = members.find(
                  (item) => String(item.userId) === event.target.value,
                );
                if (!next) return;
                setAssigneeId(next.userId);
                setRole(next.jobs[0]);
              }}
            />
          ) : (
            (task.assignee?.name ?? <span className="text-fg-faint">없음</span>)
          )}
        </Row>
        <Row label="역할">
          {isEditing && member && member.jobs.length > 1 ? (
            <Select
              variant="dialog"
              aria-label="역할"
              value={role ?? ''}
              options={member.jobs.map((job) => ({
                value: job,
                label: JOB_LABEL[job],
              }))}
              onChange={(event) => setRole(event.target.value as Job)}
            />
          ) : isEditing ? (
            <p className="flex h-10 items-center rounded-[10px] bg-fill px-3 text-fg-sub">
              {role ? JOB_LABEL[role] : '없음'}
            </p>
          ) : task.role ? (
            JOB_LABEL[task.role]
          ) : (
            <span className="text-fg-faint">없음</span>
          )}
        </Row>
        <Row label="기간">
          {isEditing ? (
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-1.5">
                <input
                  type="date"
                  aria-label="시작일"
                  value={startDate}
                  onChange={(event) => setStartDate(event.target.value)}
                  className={DATE_CLASS}
                />
                <span aria-hidden="true">~</span>
                <input
                  type="date"
                  aria-label="종료일"
                  aria-invalid={isPeriodInvalid || undefined}
                  value={endDate}
                  onChange={(event) => setEndDate(event.target.value)}
                  className={DATE_CLASS}
                />
              </div>
              {isPeriodInvalid && (
                <p className="text-xs text-danger">
                  종료일은 시작일과 같거나 뒤여야 해요.
                </p>
              )}
            </div>
          ) : (
            (period ?? <span className="text-fg-faint">없음</span>)
          )}
        </Row>
        <Row label="상위 태스크">
          {isEditing ? (
            <Select
              variant="dialog"
              aria-label="상위 태스크"
              value={parentId === null ? '' : String(parentId)}
              options={[
                { value: '', label: '없음' },
                ...parentOptions
                  .filter((option) => option.taskId !== task.taskId)
                  .map((option) => ({
                    value: String(option.taskId),
                    label: `${option.label} ${option.title}`,
                  })),
              ]}
              onChange={(event) =>
                setParentId(
                  event.target.value === '' ? null : Number(event.target.value),
                )
              }
            />
          ) : task.parent ? (
            `${task.parent.label} ${task.parent.title}`
          ) : (
            <span className="text-fg-faint">없음</span>
          )}
        </Row>
        {isGithubConnected && (
          <>
            <Row label="PR 머지">
              {mergedCount} / {pullRequests.length}
            </Row>
            <Row label="커밋">{commitCount}개</Row>
          </>
        )}
      </dl>

      {task.children.length > 0 && (
        <section className="flex flex-col gap-2.5">
          <div className="flex items-center justify-between text-[13px] leading-normal">
            <h3 className="font-semibold">세부 작업</h3>
            <span className="text-xs text-fg-sub">
              {doneChildren} / {task.children.length}
            </span>
          </div>
          <ul className="flex flex-col gap-2">
            {task.children.map((child) => (
              <li
                key={child.taskId}
                className="flex items-center gap-2 text-[13px] leading-normal"
              >
                <span
                  aria-hidden="true"
                  className="size-1.5 rounded-full bg-dot-gray"
                />
                <span className="text-xs text-fg-sub">{child.label}</span>
                <span className="flex-1 truncate">{child.title}</span>
                <span className="text-xs text-fg-sub">
                  {TASK_STATUS[child.status].label}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ConfirmDialog
        isOpen={isConfirmOpen}
        title={`${task.label} 담당자를 ${assigneeName} 님으로 바꿀까요?`}
        confirmLabel="바꾸기"
        onConfirm={save}
        onCancel={() => setIsConfirmOpen(false)}
      />
    </div>
  );
};

export default TaskInfoPanel;
