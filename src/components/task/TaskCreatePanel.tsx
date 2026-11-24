import { useEffect, useId, useRef, useState } from 'react';

import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Textarea from '@/components/ui/Textarea';
import { addDaysFromToday, todayInSeoul } from '@/lib/date';
import { JOB_LABEL } from '@/types/code';

import type { TaskCreateRequest, TaskRequirement } from '@/features/task/types';
import type { Job } from '@/types/code';

export interface TaskMemberOption {
  userId: number;
  name: string;
  // 개발 직무만 (프론트엔드 · 백엔드)
  jobs: Job[];
}

interface TaskCreatePanelProps {
  // + 태스크를 요구사항 줄에서 눌렀으면 그 요구사항을 골라 둠
  initialRequirementId: number | null;
  // 고를 수 있는 요구사항 (목록에 있는 요구사항)
  requirements: TaskRequirement[];
  // 결정 대기 이슈로 막힌 요구사항
  blockedRequirementIds: number[];
  parentOptions: {
    taskId: number;
    label: string;
    title: string;
    requirementId: number | null;
  }[];
  members: TaskMemberOption[];
  // 처음 고를 담당 (나)
  defaultAssigneeId: number | null;
  isSaving: boolean;
  onClose: () => void;
  onCreate: (request: TaskCreateRequest) => void;
}

// 새 태스크 기본 기간: 오늘부터 5일
const DEFAULT_DAYS = 4;

const DATE_CLASS =
  'h-10 min-w-0 flex-1 rounded-[10px] border border-input-border bg-surface px-3 text-sm leading-normal outline-none focus:border-primary focus:ring-[0.5px] focus:ring-primary';

// 10g 태스크 추가 · 10h 역할이 여러 개인 담당 (오른쪽 패널)
const TaskCreatePanel = ({
  initialRequirementId,
  requirements,
  blockedRequirementIds,
  parentOptions,
  members,
  defaultAssigneeId,
  isSaving,
  onClose,
  onCreate,
}: TaskCreatePanelProps) => {
  const titleId = useId();
  const titleInputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState('');
  const [requirementId, setRequirementId] = useState(initialRequirementId);
  const [parentId, setParentId] = useState<number | null>(null);
  const [assigneeId, setAssigneeId] = useState<number | null>(
    members.find((item) => item.userId === defaultAssigneeId)?.userId ??
      members[0]?.userId ??
      null,
  );
  const member = members.find((item) => item.userId === assigneeId);
  const [role, setRole] = useState<Job | null>(member?.jobs[0] ?? null);
  // TODO: 시안의 달력(15b)으로 교체. 지금은 브라우저 날짜 입력
  const [startDate, setStartDate] = useState(todayInSeoul);
  const [endDate, setEndDate] = useState(() => addDaysFromToday(DEFAULT_DAYS));
  const [description, setDescription] = useState('');
  const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false);

  // 상위 태스크를 고르면 요구사항은 상위 태스크를 따름
  const parent = parentOptions.find((task) => task.taskId === parentId);
  const linkedRequirementId = parent ? parent.requirementId : requirementId;
  const requirementOptions = [
    { value: '', label: '없음' },
    ...requirements.map((requirement) => ({
      value: String(requirement.requirementId),
      label: `${requirement.label} ${requirement.text}`,
    })),
  ];

  // 날짜를 지웠으면 저장 막기. 순서 에러는 두 날짜가 다 있을 때만
  const isPeriodEmpty = !startDate || !endDate;
  const isPeriodInvalid = !isPeriodEmpty && endDate < startDate;
  const isBlocked =
    linkedRequirementId !== null &&
    blockedRequirementIds.includes(linkedRequirementId);
  const isDirty = title.trim() !== '' || description.trim() !== '';

  useEffect(() => {
    titleInputRef.current?.focus();
  }, []);

  const requestClose = () => {
    if (isDirty) setIsLeaveConfirmOpen(true);
    else onClose();
  };

  useEffect(() => {
    if (isLeaveConfirmOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.defaultPrevented) requestClose();
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  });

  const handleCreate = () => {
    onCreate({
      title: title.trim(),
      requirementId: parent ? undefined : (requirementId ?? undefined),
      parentId: parentId ?? undefined,
      assigneeId: assigneeId ?? undefined,
      role: role ?? undefined,
      startDate,
      endDate,
      description: description.trim() || undefined,
    });
  };

  return (
    <>
      <aside
        role="dialog"
        aria-labelledby={titleId}
        className="fixed top-14 right-0 bottom-0 z-30 flex w-[400px] flex-col gap-5 overflow-y-auto border-l border-line bg-surface p-6 shadow-pop"
      >
        <div className="flex items-center justify-between">
          <h2 id={titleId} className="text-lg leading-normal font-semibold">
            새 태스크
          </h2>
          <button
            type="button"
            aria-label="닫기"
            onClick={requestClose}
            className="cursor-pointer px-1 text-fg-muted"
          >
            <span aria-hidden="true">✕</span>
          </button>
        </div>

        <Input
          ref={titleInputRef}
          variant="dialog"
          label="제목"
          isRequired
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />

        <div className="flex flex-col gap-1.5">
          <Select
            variant="dialog"
            label="연결 요구사항"
            value={
              linkedRequirementId === null ? '' : String(linkedRequirementId)
            }
            options={requirementOptions}
            disabled={parent !== undefined}
            onChange={(event) =>
              setRequirementId(
                event.target.value === '' ? null : Number(event.target.value),
              )
            }
          />
          {isBlocked && (
            <p className="text-xs leading-normal text-conflict">
              결정 대기 · 막힘
            </p>
          )}
        </div>

        <Select
          variant="dialog"
          label="상위 태스크"
          value={parentId === null ? '' : String(parentId)}
          options={[
            { value: '', label: '없음' },
            ...parentOptions.map((task) => ({
              value: String(task.taskId),
              label: `${task.label} ${task.title}`,
            })),
          ]}
          onChange={(event) =>
            setParentId(
              event.target.value === '' ? null : Number(event.target.value),
            )
          }
        />

        <div className="grid grid-cols-2 gap-3">
          <Select
            variant="dialog"
            label="담당"
            value={assigneeId === null ? '' : String(assigneeId)}
            options={[
              { value: '', label: '없음' },
              ...members.map((item) => ({
                value: String(item.userId),
                label: item.name,
              })),
            ]}
            onChange={(event) => {
              const next = members.find(
                (item) => item.userId === Number(event.target.value),
              );
              setAssigneeId(next?.userId ?? null);
              setRole(next?.jobs[0] ?? null);
            }}
          />
          {/* 담당의 역할이 하나면 자동, 여러 개면 고르기 */}
          {member && member.jobs.length > 1 ? (
            <Select
              variant="dialog"
              label="역할"
              value={role ?? ''}
              options={member.jobs.map((job) => ({
                value: job,
                label: JOB_LABEL[job],
              }))}
              onChange={(event) => setRole(event.target.value as Job)}
            />
          ) : (
            <div className="flex flex-col gap-1.5">
              <p className="text-[13px] leading-normal font-medium">역할</p>
              <p className="flex h-10 items-center rounded-[10px] bg-fill px-3 text-sm leading-normal text-fg-sub">
                {role ? JOB_LABEL[role] : '—'}
              </p>
            </div>
          )}
        </div>

        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-[13px] leading-normal font-medium">
            기간
          </legend>
          <div className="flex items-center gap-2">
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
            <p className="text-[13px] leading-normal text-danger">
              종료일은 시작일과 같거나 뒤여야 해요.
            </p>
          )}
        </fieldset>

        <Textarea
          variant="dialog"
          label="설명"
          placeholder="작업 내용을 적어 주세요"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />

        <div className="mt-auto flex justify-end gap-2">
          <Button variant="secondary" size="lg" onClick={requestClose}>
            취소
          </Button>
          <Button
            size="lg"
            disabled={!title.trim() || isPeriodEmpty || isPeriodInvalid}
            isLoading={isSaving}
            onClick={handleCreate}
          >
            만들기
          </Button>
        </div>
      </aside>

      <ConfirmDialog
        isOpen={isLeaveConfirmOpen}
        title="쓰던 내용이 저장되지 않아요. 닫을까요?"
        confirmLabel="닫기"
        cancelLabel="계속 쓰기"
        onConfirm={onClose}
        onCancel={() => setIsLeaveConfirmOpen(false)}
      />
    </>
  );
};

export default TaskCreatePanel;
