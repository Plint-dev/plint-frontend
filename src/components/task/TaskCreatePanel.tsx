import { useEffect, useId, useRef, useState } from 'react';

import { isPendingStatus } from '@/components/issue/issueLabels';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Textarea from '@/components/ui/Textarea';
import { MOCK_ISSUES } from '@/mocks/issue';
import { MOCK_REQUIREMENTS } from '@/mocks/requirement';
import { MOCK_TASK_MEMBERS } from '@/mocks/task';
import { JOB_LABEL } from '@/types/code';

import type { Job } from '@/types/code';

export interface TaskDraft {
  title: string;
  requirementLabel: string;
  parentLabel: string;
  assignee: string;
  role: Job;
  period: string;
  isBlocked: boolean;
}

interface TaskCreatePanelProps {
  // + 태스크를 요구사항 줄에서 눌렀으면 그 요구사항을 골라 둠
  initialRequirement: string;
  parentOptions: { label: string; title: string }[];
  onClose: () => void;
  onCreate: (draft: TaskDraft) => void;
}

const REQUIREMENT_OPTIONS = [
  { value: '', label: '없음' },
  ...MOCK_REQUIREMENTS.filter((requirement) => requirement.change !== 'DELETED')
    .sort((a, b) => a.id - b.id)
    .map((requirement) => ({
      value: requirement.label,
      label: `${requirement.label} ${requirement.text}`,
    })),
];

const MEMBER_OPTIONS = MOCK_TASK_MEMBERS.map((member) => ({
  value: member.name,
  label: member.name,
}));

// 연결 요구사항에 결정 대기 이슈가 있으면 새 태스크도 막힘
const isBlockedRequirement = (label: string) =>
  MOCK_ISSUES.some(
    (issue) =>
      isPendingStatus(issue.status) && issue.requirementLabels.includes(label),
  );

const formatPeriod = (start: string, end: string) => {
  const short = (date: string) => {
    const [, month, day] = date.split('-').map(Number);
    return `${month}/${day}`;
  };
  return `${short(start)} ~ ${short(end)}`;
};

const DATE_CLASS =
  'h-10 min-w-0 flex-1 rounded-[10px] border border-input-border bg-surface px-3 text-sm leading-normal outline-none focus:border-primary focus:ring-[0.5px] focus:ring-primary';

// 10g 태스크 추가 · 10h 역할이 여러 개인 담당 (오른쪽 패널)
const TaskCreatePanel = ({
  initialRequirement,
  parentOptions,
  onClose,
  onCreate,
}: TaskCreatePanelProps) => {
  const titleId = useId();
  const titleInputRef = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState('');
  const [requirementLabel, setRequirementLabel] = useState(initialRequirement);
  const [parentLabel, setParentLabel] = useState('');
  const [assignee, setAssignee] = useState(MOCK_TASK_MEMBERS[0].name);
  const member = MOCK_TASK_MEMBERS.find((item) => item.name === assignee);
  const [role, setRole] = useState<Job>(MOCK_TASK_MEMBERS[0].jobs[0]);
  // TODO: 시안의 달력(15b)으로 교체. 지금은 브라우저 날짜 입력
  const [startDate, setStartDate] = useState('2026-10-27');
  const [endDate, setEndDate] = useState('2026-10-31');
  const [description, setDescription] = useState('');
  const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false);

  // 날짜를 지웠으면 저장 막기. 순서 에러는 두 날짜가 다 있을 때만
  const isPeriodEmpty = !startDate || !endDate;
  const isPeriodInvalid = !isPeriodEmpty && endDate < startDate;
  const isBlocked =
    requirementLabel !== '' && isBlockedRequirement(requirementLabel);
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

  // TODO: 태스크 추가 API(TSK-03) 연결
  const handleCreate = () => {
    onCreate({
      title: title.trim(),
      requirementLabel,
      parentLabel,
      assignee,
      role,
      period: formatPeriod(startDate, endDate),
      isBlocked,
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
          label="제목 (필수)"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />

        <div className="flex flex-col gap-1.5">
          <Select
            variant="dialog"
            label="연결 요구사항"
            value={requirementLabel}
            options={REQUIREMENT_OPTIONS}
            onChange={(event) => setRequirementLabel(event.target.value)}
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
          value={parentLabel}
          options={[
            { value: '', label: '없음' },
            ...parentOptions.map((task) => ({
              value: task.label,
              label: `${task.label} ${task.title}`,
            })),
          ]}
          onChange={(event) => setParentLabel(event.target.value)}
        />

        <div className="grid grid-cols-2 gap-3">
          <Select
            variant="dialog"
            label="담당"
            value={assignee}
            options={MEMBER_OPTIONS}
            onChange={(event) => {
              setAssignee(event.target.value);
              const next = MOCK_TASK_MEMBERS.find(
                (item) => item.name === event.target.value,
              );
              if (next) setRole(next.jobs[0]);
            }}
          />
          {/* 담당의 역할이 하나면 자동, 여러 개면 고르기 */}
          {member && member.jobs.length > 1 ? (
            <Select
              variant="dialog"
              label="역할"
              value={role}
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
                {JOB_LABEL[role]}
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
