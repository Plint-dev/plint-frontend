import { useId, useState } from 'react';

import {
  ISSUE_TYPE_LABEL,
  memberJobLabel,
} from '@/components/issue/issueLabels';
import RequirementPicker from '@/components/issue/RequirementPicker';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import SegmentedControl from '@/components/ui/SegmentedControl';
import Select from '@/components/ui/Select';
import Textarea from '@/components/ui/Textarea';
import useToast from '@/components/ui/useToast';
import { useTeamMembers } from '@/features/team/hooks';
import { getErrorMessage, isApiError } from '@/lib/apiError';
import { addDaysFromToday, formatMonthDay } from '@/lib/date';

import type { IssueCreateRequest, IssueType } from '@/features/issue/types';
import type { RequirementSearchItem } from '@/features/requirement/types';

interface IssueCreateModalProps {
  isOpen: boolean;
  projectId: number | undefined;
  // 담당자 목록 (팀 멤버)
  teamId: number;
  onClose: () => void;
  // 올리기 (ISS-02). 실패하면 창을 닫지 않고 안내
  onSubmit: (request: IssueCreateRequest) => Promise<unknown>;
  // 사용자 피드백에서 올릴 때 피드백 내용을 설명에 미리 채움
  initialDescription?: string;
}

const MAX_REQUIREMENTS = 5;
const DEADLINE_DAYS = 14;
// 담당자를 비우면 서버가 타입 · 요구사항에 맞춰 정함 (기본 담당자 규칙)
const AUTO_ASSIGNEE = '';

const TYPE_OPTIONS = (Object.keys(ISSUE_TYPE_LABEL) as IssueType[]).map(
  (value) => ({ value, label: ISSUE_TYPE_LABEL[value] }),
);

// 오늘(서울)부터 2주. 지난 날짜는 고를 수 없음
const getDeadlineOptions = () => [
  { value: '', label: '미정' },
  ...Array.from({ length: DEADLINE_DAYS + 1 }, (_, day) => {
    const date = addDaysFromToday(day);
    return {
      value: date,
      label:
        day === 0 ? `${formatMonthDay(date)} (오늘)` : formatMonthDay(date),
    };
  }),
];

// 09e 이슈 올리기 창 · 09f 관련 요구사항 추가 (관리자 · 관리자 아닌 멤버 모두 같음)
const IssueCreateModal = ({
  isOpen,
  projectId,
  teamId,
  onClose,
  onSubmit,
  initialDescription = '',
}: IssueCreateModalProps) => {
  const titleId = useId();
  const requirementLabelId = useId();
  const { showToast } = useToast();
  // 창을 열 때만 부름
  const membersQuery = useTeamMembers(teamId, isOpen);
  const [title, setTitle] = useState('');
  const [requirements, setRequirements] = useState<RequirementSearchItem[]>([]);
  const [issueType, setIssueType] = useState<IssueType>('PLANNING');
  const [assigneeId, setAssigneeId] = useState(AUTO_ASSIGNEE);
  const [deadline, setDeadline] = useState('');
  const [description, setDescription] = useState(initialDescription);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // 같은 요구사항에 진행 중인 이슈가 있으면 서버가 알려 줌 (409)
  const [duplicateMessage, setDuplicateMessage] = useState<string | null>(null);
  const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false);

  const assigneeOptions = [
    { value: AUTO_ASSIGNEE, label: '자동 (기본 담당자)' },
    ...(membersQuery.data ?? []).map((member) => ({
      value: String(member.userId),
      label:
        member.jobs.length > 0
          ? `${member.name} (${memberJobLabel(member)})`
          : member.name,
    })),
  ];

  const isDirty =
    title.trim() !== '' ||
    requirements.length > 0 ||
    description.trim() !== initialDescription.trim();

  const reset = () => {
    setTitle('');
    setRequirements([]);
    setIssueType('PLANNING');
    setAssigneeId(AUTO_ASSIGNEE);
    setDeadline('');
    setDescription('');
    setDuplicateMessage(null);
  };

  const close = () => {
    setIsLeaveConfirmOpen(false);
    reset();
    onClose();
  };

  // 쓰던 내용이 있으면 한 번 더 묻고 닫음
  const requestClose = () => {
    if (isDirty) setIsLeaveConfirmOpen(true);
    else close();
  };

  const toggleRequirement = (requirement: RequirementSearchItem) => {
    setDuplicateMessage(null);
    setRequirements((prev) =>
      prev.some((item) => item.requirementId === requirement.requirementId)
        ? prev.filter(
            (item) => item.requirementId !== requirement.requirementId,
          )
        : [...prev, requirement],
    );
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      await onSubmit({
        title: title.trim(),
        issueType,
        requirementIds: requirements.map((item) => item.requirementId),
        assigneeId: assigneeId ? Number(assigneeId) : undefined,
        deadline: deadline || undefined,
        description: description.trim() || undefined,
      });
      reset();
    } catch (error) {
      if (isApiError(error, 'ISSUE_409_OPEN_ISSUE_EXISTS')) {
        setDuplicateMessage(getErrorMessage(error));
        return;
      }
      // 권한 없음은 전체 처리(ForbiddenHandler)가 알림
      if (isApiError(error, 'COMMON_403_FORBIDDEN')) return;
      showToast({ type: 'error', message: getErrorMessage(error) });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      <Modal
        isOpen={isOpen && !isLeaveConfirmOpen}
        onClose={requestClose}
        labelledBy={titleId}
        allowOverflow
        className="flex w-[560px] flex-col gap-5"
      >
        <h2 id={titleId} className="text-lg leading-normal font-semibold">
          이슈 올리기
        </h2>

        <Input
          variant="dialog"
          label="제목"
          placeholder="어떤 문제인지 한 줄로 써 주세요"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
        />

        <div className="flex flex-col gap-1.5">
          <p
            id={requirementLabelId}
            className="text-[13px] leading-normal font-medium"
          >
            관련 요구사항
          </p>
          <div
            role="group"
            aria-labelledby={requirementLabelId}
            className="flex flex-wrap items-center gap-2"
          >
            {requirements.map((requirement) => (
              <span
                key={requirement.requirementId}
                className="flex h-7 max-w-[240px] items-center gap-1.5 rounded-md bg-secondary pr-1.5 pl-2.5 text-[13px] leading-normal font-medium"
              >
                <span className="truncate">
                  {requirement.label} {requirement.text}
                </span>
                <button
                  type="button"
                  aria-label={`${requirement.label} 빼기`}
                  onClick={() => toggleRequirement(requirement)}
                  className="cursor-pointer px-1 text-fg-muted"
                >
                  <span aria-hidden="true">✕</span>
                </button>
              </span>
            ))}
            <RequirementPicker
              projectId={projectId}
              selectedIds={requirements.map((item) => item.requirementId)}
              onToggle={toggleRequirement}
              isFull={requirements.length >= MAX_REQUIREMENTS}
            />
          </div>
          {duplicateMessage && (
            <p role="alert" className="text-xs leading-normal text-conflict">
              {duplicateMessage}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-1.5">
          <p className="text-[13px] leading-normal font-medium">타입</p>
          <SegmentedControl
            label="타입"
            options={TYPE_OPTIONS}
            value={issueType}
            onChange={setIssueType}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <Select
            variant="dialog"
            label="담당자"
            value={assigneeId}
            options={assigneeOptions}
            onChange={(event) => setAssigneeId(event.target.value)}
          />
          <Select
            variant="dialog"
            label="결정 기한 (선택)"
            value={deadline}
            options={getDeadlineOptions()}
            onChange={(event) => setDeadline(event.target.value)}
          />
        </div>

        <Textarea
          variant="dialog"
          label="설명 (선택)"
          placeholder="결제를 다시 시도할 수 있게 했는데 몇 번까지인지 정해져 있지 않아요. 개발 전에 정해 주세요."
          value={description}
          onChange={(event) => setDescription(event.target.value)}
        />

        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="lg" onClick={requestClose}>
            취소
          </Button>
          <Button
            size="lg"
            disabled={!title.trim()}
            isLoading={isSubmitting}
            onClick={() => void handleSubmit()}
          >
            올리기
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        isOpen={isOpen && isLeaveConfirmOpen}
        title="쓰던 내용이 저장되지 않아요. 닫을까요?"
        confirmLabel="닫기"
        cancelLabel="계속 쓰기"
        onConfirm={close}
        onCancel={() => setIsLeaveConfirmOpen(false)}
      />
    </>
  );
};

export default IssueCreateModal;
