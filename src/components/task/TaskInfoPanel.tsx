import { useState } from 'react';
import type { ReactNode } from 'react';

import { TASK_STATUS } from '@/components/task/taskLabels';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Select from '@/components/ui/Select';
import { MOCK_TASK_MEMBERS } from '@/mocks/task';
import { JOB_LABEL } from '@/types/code';

import type { Task, TaskDetail } from '@/mocks/task';
import type { Job } from '@/types/code';

export interface TaskInfoValues {
  assignee: string;
  role: Job;
  period: string;
  parent?: string;
}

interface TaskInfoPanelProps {
  task: Task;
  detail: TaskDetail;
  isGithubConnected: boolean;
  parentOptions: { label: string; title: string }[];
  onSave: (values: TaskInfoValues) => void;
}

// 목업 기간 '10/20 ~ 10/24' ↔ 날짜 입력 값 (2026년 기준)
const toDateValue = (text: string) => {
  const [month, day] = text.trim().split('/').map(Number);
  return `2026-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
};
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
  detail,
  isGithubConnected,
  parentOptions,
  onSave,
}: TaskInfoPanelProps) => {
  const [isEditing, setIsEditing] = useState(false);
  const [assignee, setAssignee] = useState(task.assignee);
  const [role, setRole] = useState<Job>(task.role);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [parent, setParent] = useState(detail.parent ?? '');
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const member = MOCK_TASK_MEMBERS.find((item) => item.name === assignee);
  // 날짜를 지웠으면 저장 막기. 순서 에러는 두 날짜가 다 있을 때만
  const isPeriodEmpty = !startDate || !endDate;
  const isPeriodInvalid = !isPeriodEmpty && endDate < startDate;
  const mergedCount = detail.pullRequests.filter(
    (pr) => pr.state === 'MERGED',
  ).length;
  const commitCount = detail.pullRequests.reduce(
    (sum, pr) => sum + pr.commits.length,
    0,
  );
  const doneChildren = task.children.filter(
    (child) => child.status === 'DONE',
  ).length;

  const startEdit = () => {
    const [start, end] = task.period.split('~');
    setAssignee(task.assignee);
    setRole(task.role);
    setStartDate(toDateValue(start));
    setEndDate(toDateValue(end));
    setParent(detail.parent ?? '');
    setIsEditing(true);
  };

  // TODO: 태스크 수정 API(TSK-05) 연결. 실패하면 토스트 후 수정 모드 유지
  const save = () => {
    onSave({
      assignee,
      role,
      period: `${toShort(startDate)} ~ ${toShort(endDate)}`,
      parent: parent || undefined,
    });
    setIsConfirmOpen(false);
    setIsEditing(false);
  };

  // 담당을 바꾸면 새 담당에게 알림이 가서 한 번 더 확인
  const requestSave = () => {
    if (assignee !== task.assignee) setIsConfirmOpen(true);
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
              value={assignee}
              options={MOCK_TASK_MEMBERS.map((item) => ({
                value: item.name,
                label: item.name,
              }))}
              onChange={(event) => {
                setAssignee(event.target.value);
                const next = MOCK_TASK_MEMBERS.find(
                  (item) => item.name === event.target.value,
                );
                if (next) setRole(next.jobs[0]);
              }}
            />
          ) : (
            task.assignee
          )}
        </Row>
        <Row label="역할">
          {isEditing && member && member.jobs.length > 1 ? (
            <Select
              variant="dialog"
              aria-label="역할"
              value={role}
              options={member.jobs.map((job) => ({
                value: job,
                label: JOB_LABEL[job],
              }))}
              onChange={(event) => setRole(event.target.value as Job)}
            />
          ) : isEditing ? (
            <p className="flex h-10 items-center rounded-[10px] bg-fill px-3 text-fg-sub">
              {JOB_LABEL[role]}
            </p>
          ) : (
            JOB_LABEL[task.role]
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
            task.period
          )}
        </Row>
        <Row label="상위 태스크">
          {isEditing ? (
            <Select
              variant="dialog"
              aria-label="상위 태스크"
              value={parent}
              options={[
                { value: '', label: '없음' },
                ...parentOptions
                  .filter((option) => option.label !== task.label)
                  .map((option) => ({
                    value: `${option.label} ${option.title}`,
                    label: `${option.label} ${option.title}`,
                  })),
              ]}
              onChange={(event) => setParent(event.target.value)}
            />
          ) : (
            (detail.parent ?? <span className="text-fg-faint">없음</span>)
          )}
        </Row>
        {isGithubConnected && (
          <>
            <Row label="PR 머지">
              {mergedCount} / {detail.pullRequests.length}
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
                key={child.id}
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
        title={`${task.label} 담당자를 ${assignee} 님으로 바꿀까요?`}
        confirmLabel="바꾸기"
        onConfirm={save}
        onCancel={() => setIsConfirmOpen(false)}
      />
    </div>
  );
};

export default TaskInfoPanel;
