import { useId, useState } from 'react';

import {
  ISSUE_TYPE_LABEL,
  formatDate,
  isPendingStatus,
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
import { MOCK_ISSUE_MEMBERS, MOCK_ME, MOCK_TODAY } from '@/mocks/issue';
import { MOCK_REQUIREMENTS } from '@/mocks/requirement';

import type { IssueListItem, IssueType } from '@/mocks/issue';

export interface IssueDraft {
  title: string;
  // 설명 (선택). 비우면 빈 문자열
  description: string;
  requirementLabels: string[];
  issueType: IssueType;
  assignee: string;
  // 오늘부터 남은 날. 비우면 기한 미정
  dDay?: number;
}

interface IssueCreateModalProps {
  isOpen: boolean;
  // 같은 요구사항에 진행 중인 이슈가 있는지 보려고 받음
  issues: IssueListItem[];
  onClose: () => void;
  onSubmit: (draft: IssueDraft) => void;
  // 사용자 피드백에서 올릴 때 피드백 내용을 설명에 미리 채움
  initialDescription?: string;
}

const MAX_REQUIREMENTS = 5;
const DEADLINE_DAYS = 14;

const TYPE_OPTIONS = (Object.keys(ISSUE_TYPE_LABEL) as IssueType[]).map(
  (value) => ({ value, label: ISSUE_TYPE_LABEL[value] }),
);

const ASSIGNEE_OPTIONS = [MOCK_ME, ...MOCK_ISSUE_MEMBERS].map((member) => ({
  value: member.name,
  label: `${member.name} (${memberJobLabel(member)})`,
}));

// 오늘 이전 날짜는 고를 수 없음
const DEADLINE_OPTIONS = [
  { value: '', label: '미정' },
  ...Array.from({ length: DEADLINE_DAYS + 1 }, (_, day) => {
    const date = new Date(MOCK_TODAY);
    date.setDate(date.getDate() + day);
    return {
      value: String(day),
      label: day === 0 ? `${formatDate(date)} (오늘)` : formatDate(date),
    };
  }),
];

const requirementText = (label: string) =>
  MOCK_REQUIREMENTS.find((requirement) => requirement.label === label)?.text ??
  '';

// 09e 이슈 올리기 창 · 09f 관련 요구사항 추가 (관리자 · 관리자 아닌 멤버 모두 같음)
const IssueCreateModal = ({
  isOpen,
  issues,
  onClose,
  onSubmit,
  initialDescription = '',
}: IssueCreateModalProps) => {
  const titleId = useId();
  const requirementLabelId = useId();
  const [title, setTitle] = useState('');
  const [requirementLabels, setRequirementLabels] = useState<string[]>([]);
  const [issueType, setIssueType] = useState<IssueType>('PLANNING');
  // 기본 담당자는 프로젝트 관리자 (서버가 타입에 따라 정함)
  const [assignee, setAssignee] = useState(MOCK_ME.name);
  const [deadline, setDeadline] = useState('');
  const [description, setDescription] = useState(initialDescription);
  const [isLeaveConfirmOpen, setIsLeaveConfirmOpen] = useState(false);

  const isDirty =
    title.trim() !== '' ||
    requirementLabels.length > 0 ||
    description.trim() !== initialDescription.trim();

  // 고른 요구사항에 이미 진행 중인 이슈가 있으면 안내 (중복 방지)
  const duplicate = issues.find(
    (issue) =>
      isPendingStatus(issue.status) &&
      issue.requirementLabels.some((label) =>
        requirementLabels.includes(label),
      ),
  );

  const reset = () => {
    setTitle('');
    setRequirementLabels([]);
    setIssueType('PLANNING');
    setAssignee(MOCK_ME.name);
    setDeadline('');
    setDescription('');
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

  const toggleRequirement = (label: string) => {
    setRequirementLabels((prev) =>
      prev.includes(label)
        ? prev.filter((item) => item !== label)
        : [...prev, label],
    );
  };

  // TODO: 이슈 올리기 API(ISS-02) 연결
  const handleSubmit = () => {
    onSubmit({
      title: title.trim(),
      description: description.trim(),
      requirementLabels,
      issueType,
      assignee,
      dDay: deadline === '' ? undefined : Number(deadline),
    });
    reset();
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
            {requirementLabels.map((label) => (
              <span
                key={label}
                className="flex h-7 max-w-[240px] items-center gap-1.5 rounded-md bg-secondary pr-1.5 pl-2.5 text-[13px] leading-normal font-medium"
              >
                <span className="truncate">
                  {label} {requirementText(label)}
                </span>
                <button
                  type="button"
                  aria-label={`${label} 빼기`}
                  onClick={() => toggleRequirement(label)}
                  className="cursor-pointer px-1 text-fg-muted"
                >
                  <span aria-hidden="true">✕</span>
                </button>
              </span>
            ))}
            <RequirementPicker
              selected={requirementLabels}
              onToggle={toggleRequirement}
              isFull={requirementLabels.length >= MAX_REQUIREMENTS}
            />
          </div>
          {duplicate && (
            <p className="text-xs leading-normal text-conflict">
              이 요구사항에 진행 중인 이슈({duplicate.label})가 있어요.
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
            value={assignee}
            options={ASSIGNEE_OPTIONS}
            onChange={(event) => setAssignee(event.target.value)}
          />
          <Select
            variant="dialog"
            label="결정 기한 (선택)"
            value={deadline}
            options={DEADLINE_OPTIONS}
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
          <Button size="lg" disabled={!title.trim()} onClick={handleSubmit}>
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
