import { useCallback, useId, useState } from 'react';

import { formatDate, memberJobLabel } from '@/components/issue/issueLabels';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';
import Popover from '@/components/ui/Popover';
import Select from '@/components/ui/Select';
import Textarea from '@/components/ui/Textarea';
import { cn } from '@/lib/cn';
import {
  MOCK_ISSUE_MEMBERS,
  MOCK_RECOMMENDED_MEMBER_IDS,
  MOCK_TODAY,
} from '@/mocks/issue';

import type { IssueMember } from '@/mocks/issue';

export interface OpinionRequestDraft {
  members: IssueMember[];
  content: string;
  deadline: string;
}

interface OpinionRequestModalProps {
  isOpen: boolean;
  issueTitle: string;
  // 결정 기한까지 남은 날. 요청 기한은 이 날을 넘길 수 없음
  issueDDay?: number;
  // 이미 의견을 보낸 사람은 다시 고를 수 없음
  answeredNames: string[];
  onClose: () => void;
  onSubmit: (draft: OpinionRequestDraft) => void;
}

const DEFAULT_DEADLINE_DAYS = 14;

// TODO: 의견 요청 대상 추천 API(ISS-06) 연결
const RECOMMENDED = MOCK_ISSUE_MEMBERS.filter((member) =>
  MOCK_RECOMMENDED_MEMBER_IDS.includes(member.userId),
);
const OTHERS = MOCK_ISSUE_MEMBERS.filter(
  (member) => !MOCK_RECOMMENDED_MEMBER_IDS.includes(member.userId),
);

const getDeadlineOptions = (issueDDay?: number) => {
  const lastDay = Math.max(0, issueDDay ?? DEFAULT_DEADLINE_DAYS);
  return Array.from({ length: lastDay + 1 }, (_, day) => {
    const date = new Date(MOCK_TODAY);
    date.setDate(date.getDate() + day);
    const label = formatDate(date);
    return { value: label, label: day === 0 ? `${label} (오늘)` : label };
  });
};

// 09c 의견 요청 창 · 09d 사람 추가 (관리자만)
const OpinionRequestModal = ({
  isOpen,
  issueTitle,
  issueDDay,
  answeredNames,
  onClose,
  onSubmit,
}: OpinionRequestModalProps) => {
  const titleId = useId();
  const recipientLabelId = useId();
  const deadlineOptions = getDeadlineOptions(issueDDay);
  // 시안처럼 첫 추천 팀원을 골라 둔 채로 열림
  const [selectedIds, setSelectedIds] = useState<number[]>([
    RECOMMENDED[0].userId,
  ]);
  const [content, setContent] = useState('');
  const [deadline, setDeadline] = useState(deadlineOptions[0].value);
  const [errors, setErrors] = useState<{
    members?: string;
    content?: string;
  }>({});
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [query, setQuery] = useState('');
  const closePicker = useCallback(() => setIsPickerOpen(false), []);

  const isAnswered = (member: IssueMember) =>
    answeredNames.includes(member.name);

  const toggle = (member: IssueMember) => {
    setSelectedIds((prev) =>
      prev.includes(member.userId)
        ? prev.filter((id) => id !== member.userId)
        : [...prev, member.userId],
    );
    setErrors((prev) => ({ ...prev, members: undefined }));
  };

  // 칩: 추천 팀원은 늘 보이고, 그 외는 고른 사람만
  const chips = [
    ...RECOMMENDED,
    ...OTHERS.filter((member) => selectedIds.includes(member.userId)),
  ];

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (member: IssueMember) => {
    const target = `${member.name} ${memberJobLabel(member)}`.toLowerCase();
    return words.every((word) => target.includes(word));
  };
  const recommendedResults = RECOMMENDED.filter(matches);
  const otherResults = OTHERS.filter(matches);

  // TODO: 의견 요청 API(ISS-07) 연결
  const handleSubmit = () => {
    const nextErrors = {
      members:
        selectedIds.length === 0
          ? '의견을 요청할 팀원을 1명 이상 골라 주세요.'
          : undefined,
      content: content.trim() ? undefined : '요청사항을 입력해 주세요.',
    };
    setErrors(nextErrors);
    if (nextErrors.members || nextErrors.content) return;
    onSubmit({
      members: MOCK_ISSUE_MEMBERS.filter((member) =>
        selectedIds.includes(member.userId),
      ),
      content: content.trim(),
      deadline,
    });
  };

  const renderMemberOption = (member: IssueMember) => {
    const isChecked = selectedIds.includes(member.userId);
    const isDisabled = isAnswered(member);
    return (
      <li key={member.userId}>
        <label
          className={cn(
            'flex h-11 items-center gap-2.5 rounded-lg px-2 text-[13px] leading-normal',
            isDisabled
              ? 'cursor-not-allowed text-fg-disabled'
              : 'cursor-pointer hover:bg-primary-soft',
            isChecked && 'bg-primary-soft',
          )}
        >
          <input
            type="checkbox"
            checked={isChecked}
            disabled={isDisabled}
            onChange={() => toggle(member)}
            className="size-4 shrink-0 cursor-pointer accent-primary disabled:cursor-not-allowed"
          />
          <Avatar
            name={member.name}
            className={isDisabled ? 'opacity-50' : ''}
          />
          <span className="font-semibold">{member.name}</span>
          <span
            className={cn(
              'flex-1 text-xs',
              isDisabled ? 'text-fg-disabled' : 'text-fg-muted',
            )}
          >
            {memberJobLabel(member)}
          </span>
          {isDisabled && <span className="text-xs">이미 답함</span>}
        </label>
      </li>
    );
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      labelledBy={titleId}
      allowOverflow
      className="flex w-[560px] flex-col gap-5"
    >
      <div className="flex flex-col gap-1 leading-normal">
        <h2 id={titleId} className="text-lg font-semibold">
          의견 요청
        </h2>
        <p className="text-[13px] text-fg-sub">{issueTitle}</p>
      </div>

      <div className="flex flex-col gap-1.5">
        <p
          id={recipientLabelId}
          className="text-[13px] leading-normal font-medium"
        >
          받는 사람
        </p>
        <div
          role="group"
          aria-labelledby={recipientLabelId}
          className="flex flex-wrap items-center gap-2"
        >
          {chips.map((member) => {
            const isSelected = selectedIds.includes(member.userId);
            return (
              <button
                key={member.userId}
                type="button"
                aria-pressed={isSelected}
                disabled={isAnswered(member)}
                onClick={() => toggle(member)}
                className={cn(
                  'flex h-[34px] cursor-pointer items-center gap-1.5 rounded-lg border px-3 text-[13px] leading-normal disabled:cursor-not-allowed disabled:opacity-40',
                  isSelected
                    ? 'border-dark bg-dark text-white'
                    : 'border-input-border bg-surface text-fg',
                )}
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
                {isSelected &&
                  MOCK_RECOMMENDED_MEMBER_IDS.includes(member.userId) && (
                    <span className="rounded bg-white/20 px-1 text-[11px]">
                      추천
                    </span>
                  )}
              </button>
            );
          })}
          <Popover
            isOpen={isPickerOpen}
            onClose={closePicker}
            panelClassName="left-0 w-[300px] gap-1 p-2"
            trigger={
              <button
                type="button"
                aria-expanded={isPickerOpen}
                onClick={() => setIsPickerOpen(!isPickerOpen)}
                className="cursor-pointer px-1 text-[13px] leading-normal font-medium text-primary"
              >
                + 사람 추가
              </button>
            }
          >
            <input
              type="search"
              aria-label="팀원 찾기"
              placeholder="이름이나 역할로 찾기"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="h-9 w-full rounded-lg bg-subtle px-3 text-[13px] leading-normal outline-none placeholder:text-fg-muted focus:ring-[1.5px] focus:ring-primary"
            />
            {recommendedResults.length + otherResults.length === 0 ? (
              <p className="px-2 py-4 text-[13px] leading-normal text-fg-sub">
                검색 결과가 없거나 고를 수 없는 팀원이에요.
              </p>
            ) : (
              // 짧은 화면에서도 아래 팀원까지 닿게 목록 안에서 스크롤
              <div className="flex max-h-[min(320px,50vh)] flex-col overflow-y-auto">
                {recommendedResults.length > 0 && (
                  <>
                    <p className="px-2 pt-2 pb-1 text-xs leading-normal text-fg-sub">
                      추천
                    </p>
                    <ul>{recommendedResults.map(renderMemberOption)}</ul>
                  </>
                )}
                {otherResults.length > 0 && (
                  <>
                    <p className="px-2 pt-2 pb-1 text-xs leading-normal text-fg-sub">
                      팀원
                    </p>
                    <ul>{otherResults.map(renderMemberOption)}</ul>
                  </>
                )}
              </div>
            )}
          </Popover>
        </div>
        {errors.members && (
          <p className="text-[13px] leading-normal text-danger">
            {errors.members}
          </p>
        )}
      </div>

      <Textarea
        variant="dialog"
        label="요청사항"
        placeholder="결제할 때만 2단계 인증을 받으면 결제 화면이 몇 단계 늘어나요? 이탈이 걱정되는 부분도 알려 주세요."
        value={content}
        error={errors.content}
        onChange={(event) => {
          setContent(event.target.value);
          setErrors((prev) => ({ ...prev, content: undefined }));
        }}
      />

      <div className="w-fit">
        <Select
          variant="dialog"
          label="기한"
          value={deadline}
          options={deadlineOptions}
          onChange={(event) => setDeadline(event.target.value)}
        />
      </div>

      <div className="flex justify-end gap-2">
        <Button variant="secondary" size="lg" onClick={onClose}>
          취소
        </Button>
        <Button size="lg" onClick={handleSubmit}>
          요청 보내기
        </Button>
      </div>
    </Modal>
  );
};

export default OpinionRequestModal;
