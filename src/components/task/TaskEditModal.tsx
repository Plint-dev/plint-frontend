import { useCallback, useId, useState } from 'react';

import { memberJobLabel } from '@/components/issue/issueLabels';
import { getAssigneeOptions } from '@/components/task/taskAssignee';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import Popover from '@/components/ui/Popover';
import Select from '@/components/ui/Select';
import { cn } from '@/lib/cn';
import { JOB_LABEL } from '@/types/code';

import type { TaskAssigneeOption } from '@/components/task/taskAssignee';
import type { TaskMemberOption } from '@/components/task/TaskCreatePanel';
import type {
  TaskDetail,
  TaskGroup,
  TaskPatchRequest,
} from '@/features/task/types';
import type { Job } from '@/types/code';

interface TaskEditModalProps {
  task: TaskDetail;
  // 담당으로 고를 수 있는 개발 직무 멤버
  members: TaskMemberOption[];
  // 담당 추천에 쓰는 프로젝트 전체 태스크
  groups: TaskGroup[];
  parentOptions: { taskId: number; label: string; title: string }[];
  // 바뀐 칸만 보냄. 실패하면(토스트는 화면에서) 창을 그대로 둠
  onSave: (request: TaskPatchRequest) => Promise<unknown>;
  isSaving: boolean;
  onClose: () => void;
}

const LABEL_CLASS = 'text-[13px] leading-normal font-medium';

const chipClass = (isSelected: boolean) =>
  cn(
    'flex h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-[13px] leading-normal focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary',
    isSelected
      ? 'border-dark bg-dark text-white'
      : 'border-input-border bg-surface text-fg',
  );

// 11b 태스크 정보 수정 창 (열 때마다 새로 그려서 입력이 남지 않음) · 11c 담당 바꾸기 확인
const TaskEditModal = ({
  task,
  members,
  groups,
  parentOptions,
  onSave,
  isSaving,
  onClose,
}: TaskEditModalProps) => {
  const titleId = useId();
  const assigneeLabelId = useId();

  const initialAssigneeId = task.assignee?.userId ?? null;
  const initialParentId = task.parent?.taskId ?? null;
  const initialStart = task.startDate ?? '';
  const initialEnd = task.endDate ?? '';

  const [assigneeId, setAssigneeId] = useState(initialAssigneeId);
  const [role, setRole] = useState<Job | null>(task.role);
  const [parentId, setParentId] = useState(initialParentId);
  const [startDate, setStartDate] = useState(initialStart);
  const [endDate, setEndDate] = useState(initialEnd);
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [confirm, setConfirm] = useState<'ASSIGNEE' | 'LEAVE' | null>(null);
  const closePicker = useCallback(() => setIsPickerOpen(false), []);

  const isPeriodChanged = startDate !== initialStart || endDate !== initialEnd;
  const isRangeInvalid = Boolean(startDate && endDate && endDate < startDate);
  const startError =
    isPeriodChanged && !startDate ? '시작일을 골라 주세요.' : undefined;
  const endError = isRangeInvalid
    ? '시작일과 같거나 뒤여야 해요.'
    : isPeriodChanged && !endDate
      ? '종료일을 골라 주세요.'
      : undefined;
  const period =
    startDate && endDate && !isRangeInvalid
      ? { start: startDate, end: endDate }
      : null;

  const { options, recommended } = getAssigneeOptions(
    task,
    members,
    groups,
    period,
  );
  const isRecommended = (userId: number) =>
    recommended.some((item) => item.userId === userId);
  const selected = options.find((item) => item.userId === assigneeId);
  // 추천은 늘 보이고, 추천이 아닌 사람은 골랐을 때만 (지금 담당 포함)
  const chips =
    selected && !isRecommended(selected.userId)
      ? [...recommended, selected]
      : recommended;
  const others = options.filter(
    (item) => !chips.some((chip) => chip.userId === item.userId),
  );

  const pickAssignee = (member: TaskAssigneeOption) => {
    setAssigneeId(member.userId);
    // 할 수 있는 역할이면 그대로 두고, 아니면 그 사람의 역할로
    if (role === null || !member.jobs.includes(role)) setRole(member.jobs[0]);
    closePicker();
  };

  const request: TaskPatchRequest = {};
  if (assigneeId !== null && assigneeId !== initialAssigneeId)
    request.assigneeId = assigneeId;
  if (role !== null && role !== task.role) request.role = role;
  if (isPeriodChanged && period) {
    request.startDate = period.start;
    request.endDate = period.end;
  }
  if (parentId !== initialParentId) request.parentId = parentId;
  const isDirty = isPeriodChanged || Object.keys(request).length > 0;

  const requestClose = () => {
    if (isSaving) return;
    if (isDirty) setConfirm('LEAVE');
    else onClose();
  };

  const save = () => {
    setConfirm(null);
    onSave(request).then(onClose, () => undefined);
  };

  return (
    <>
      <Modal
        isOpen
        onClose={requestClose}
        labelledBy={titleId}
        allowOverflow
        className="flex w-[560px] flex-col gap-5"
      >
        <div className="flex flex-col gap-1 leading-normal">
          <h2 id={titleId} className="text-lg font-semibold">
            태스크 정보 수정
          </h2>
          <p className="truncate text-[13px] text-fg-sub">
            {task.label} {task.title}
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <p id={assigneeLabelId} className={LABEL_CLASS}>
            담당
          </p>
          <div
            role="group"
            aria-labelledby={assigneeLabelId}
            className="flex flex-wrap items-center gap-2"
          >
            {chips.map((member) => {
              const isSelected = member.userId === assigneeId;
              return (
                <button
                  key={member.userId}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => pickAssignee(member)}
                  className={chipClass(isSelected)}
                >
                  {isSelected && <span aria-hidden="true">✓</span>}
                  <span className="font-semibold">{member.name}</span>
                  <span
                    className={cn(
                      'text-xs',
                      isSelected ? 'text-white/70' : 'text-fg-muted',
                    )}
                  >
                    {memberJobLabel(member)}
                  </span>
                  {isRecommended(member.userId) && (
                    <span
                      className={cn(
                        'rounded px-1 text-[11px]',
                        isSelected
                          ? 'bg-white/20'
                          : 'bg-primary-soft text-primary',
                      )}
                    >
                      추천
                    </span>
                  )}
                </button>
              );
            })}
            {others.length > 0 && (
              <Popover
                isOpen={isPickerOpen}
                onClose={closePicker}
                panelClassName="left-0 w-[220px] gap-1 p-2"
                trigger={
                  <button
                    type="button"
                    aria-expanded={isPickerOpen}
                    onClick={() => setIsPickerOpen(!isPickerOpen)}
                    className="cursor-pointer px-1 text-[13px] leading-normal font-medium text-primary"
                  >
                    + 다른 사람
                  </button>
                }
              >
                <ul className="flex max-h-[min(320px,50vh)] flex-col overflow-y-auto">
                  {others.map((member) => (
                    <li key={member.userId}>
                      <button
                        type="button"
                        onClick={() => pickAssignee(member)}
                        className="flex h-9 w-full cursor-pointer items-center gap-1.5 rounded-lg px-2 text-left text-[13px] leading-normal hover:bg-primary-soft focus-visible:outline-2 focus-visible:outline-primary"
                      >
                        <span className="font-semibold">{member.name}</span>
                        <span className="text-xs text-fg-muted">
                          {memberJobLabel(member)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </Popover>
            )}
          </div>
          {options.length === 0 && (
            <p className="text-xs leading-normal text-fg-sub">
              담당으로 고를 수 있는 개발 직무 팀원이 없어요.
            </p>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {selected && selected.jobs.length > 1 ? (
            <Select
              variant="dialog"
              label="역할"
              value={role ?? ''}
              options={selected.jobs.map((job) => ({
                value: job,
                label: JOB_LABEL[job],
              }))}
              onChange={(value) => setRole(value as Job)}
            />
          ) : (
            <div className="flex flex-col gap-1.5">
              <p className={LABEL_CLASS}>역할</p>
              <p className="flex h-10 items-center rounded-[10px] bg-fill px-3 text-sm text-fg-sub">
                {role ? JOB_LABEL[role] : '없음'}
              </p>
            </div>
          )}
          <Select
            variant="dialog"
            label="상위 태스크"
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
            onChange={(value) =>
              setParentId(value === '' ? null : Number(value))
            }
          />
        </div>

        <div className="grid grid-cols-2 items-start gap-3">
          <Input
            variant="dialog"
            type="date"
            label="시작일"
            value={startDate}
            error={startError}
            onChange={(event) => setStartDate(event.target.value)}
          />
          <Input
            variant="dialog"
            type="date"
            label="종료일"
            value={endDate}
            error={endError}
            onChange={(event) => setEndDate(event.target.value)}
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button
            variant="secondary"
            size="lg"
            disabled={isSaving}
            onClick={requestClose}
          >
            취소
          </Button>
          <Button
            size="lg"
            disabled={!isDirty || Boolean(startError || endError)}
            isLoading={isSaving}
            // 담당을 바꾸면 새 담당에게 알림이 가서 한 번 더 확인
            onClick={() =>
              request.assigneeId === undefined ? save() : setConfirm('ASSIGNEE')
            }
          >
            저장
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={confirm === 'ASSIGNEE'}
        title={`${task.label} 담당자를 ${selected?.name ?? ''} 님으로 바꿀까요?`}
        confirmLabel="바꾸기"
        onConfirm={save}
        onCancel={() => setConfirm(null)}
      />
      <ConfirmDialog
        isOpen={confirm === 'LEAVE'}
        title="고친 내용이 저장되지 않아요. 닫을까요?"
        confirmLabel="닫기"
        cancelLabel="계속 수정"
        onConfirm={onClose}
        onCancel={() => setConfirm(null)}
      />
    </>
  );
};

export default TaskEditModal;
