import { useCallback, useId, useState } from 'react';

import { memberJobLabel } from '@/components/issue/issueLabels';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Modal from '@/components/ui/Modal';
import Popover from '@/components/ui/Popover';
import Select from '@/components/ui/Select';
import Textarea from '@/components/ui/Textarea';
import { cn } from '@/lib/cn';
import { addDaysFromToday, daysUntil, formatMonthDay } from '@/lib/date';

import type {
  OpinionCandidate,
  OpinionCandidates,
  OpinionRequestCreate,
} from '@/features/issue/types';

interface OpinionRequestModalProps {
  isOpen: boolean;
  issueTitle: string;
  // 이슈 결정 기한 (YYYY-MM-DD). 요청 기한은 이 날을 넘길 수 없음
  issueDeadline: string | null;
  // ISS-06 추천 · 팀원 (불러오는 중이면 undefined)
  candidates: OpinionCandidates | undefined;
  isSubmitting: boolean;
  onClose: () => void;
  onSubmit: (request: OpinionRequestCreate) => void;
}

const DEFAULT_DEADLINE_DAYS = 14;

// 팀원이 많으면 칩은 2줄쯤만 보이고 나머지는 더보기로 (고른 사람은 늘 보임)
const COLLAPSED_CHIP_COUNT = 7;

// 기한 없이 보내기 (이슈 결정 기한이 이미 지난 경우)
const NO_DEADLINE = '';

// 오늘부터 이슈 결정 기한(없으면 2주)까지, 당일 포함 (서버 기준)
// 결정 기한이 지났으면 고를 날이 없어 기한 없이 보냄
const getDeadlineOptions = (issueDeadline: string | null) => {
  const lastDay = issueDeadline
    ? daysUntil(issueDeadline)
    : DEFAULT_DEADLINE_DAYS;
  if (lastDay < 0) return [{ value: NO_DEADLINE, label: '기한 없음' }];
  return Array.from({ length: lastDay + 1 }, (_, day) => {
    const date = addDaysFromToday(day);
    return {
      value: date,
      label:
        day === 0 ? `${formatMonthDay(date)} (오늘)` : formatMonthDay(date),
    };
  });
};

type IssueMember = OpinionCandidate;

// 09c 의견 요청 창 · 09d 사람 추가 (관리자만)
const OpinionRequestModal = ({
  isOpen,
  issueTitle,
  issueDeadline,
  candidates,
  isSubmitting,
  onClose,
  onSubmit,
}: OpinionRequestModalProps) => {
  const titleId = useId();
  const recipientLabelId = useId();
  const deadlineOptions = getDeadlineOptions(issueDeadline);
  const recommended = candidates?.recommended ?? [];
  const others = candidates?.members ?? [];
  // 시안처럼 첫 추천 팀원(아직 요청 · 답하지 않은)을 골라 둔 채로 열림
  const [selectedIds, setSelectedIds] = useState<number[] | null>(null);
  const firstRecommended = recommended.find(
    (member) => !member.answered && !member.alreadyRequested,
  );
  const selected =
    selectedIds ?? (firstRecommended ? [firstRecommended.userId] : []);
  const [content, setContent] = useState('');
  const [deadline, setDeadline] = useState(deadlineOptions[0].value);
  const [errors, setErrors] = useState<{
    members?: string;
    content?: string;
  }>({});
  const [isPickerOpen, setIsPickerOpen] = useState(false);
  const [isChipsExpanded, setIsChipsExpanded] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [query, setQuery] = useState('');
  const closePicker = useCallback(() => setIsPickerOpen(false), []);

  const isAnswered = (member: IssueMember) => member.answered;
  const isRecommended = (member: IssueMember) =>
    recommended.some((item) => item.userId === member.userId);

  const toggle = (member: IssueMember) => {
    setSelectedIds(
      selected.includes(member.userId)
        ? selected.filter((id) => id !== member.userId)
        : [...selected, member.userId],
    );
    setErrors((prev) => ({ ...prev, members: undefined }));
  };

  // 칩: 추천 팀원은 늘 보이고, 그 외는 고른 사람만
  const chips = [
    ...recommended,
    ...others.filter((member) => selected.includes(member.userId)),
  ];

  // 접혀 있으면 앞 몇 명 + 고른 사람만. 순서는 그대로라 누른 칩이 자리를 옮기지 않음
  const visibleChips = isChipsExpanded
    ? chips
    : chips.filter(
        (member, index) =>
          index < COLLAPSED_CHIP_COUNT || selected.includes(member.userId),
      );
  const hiddenChipCount = chips.length - visibleChips.length;
  const CHIP_TOGGLE_CLASS =
    'h-[34px] cursor-pointer rounded-lg px-2 text-[13px] leading-normal font-medium text-fg-sub hover:bg-subtle hover:text-fg';

  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matches = (member: IssueMember) => {
    const target = `${member.name} ${memberJobLabel(member)}`.toLowerCase();
    return words.every((word) => target.includes(word));
  };
  const recommendedResults = recommended.filter(matches);
  const otherResults = others.filter(matches);

  // 요청사항을 쓰고 있으면 한 번 더 묻고 닫음 (바깥 클릭 · ESC · 취소)
  const requestClose = () => {
    if (content.trim()) {
      setIsConfirmOpen(true);
      return;
    }
    onClose();
  };

  const handleSubmit = () => {
    const nextErrors = {
      members:
        selected.length === 0
          ? '의견을 요청할 팀원을 1명 이상 골라 주세요.'
          : undefined,
      content: content.trim() ? undefined : '요청사항을 입력해 주세요.',
    };
    setErrors(nextErrors);
    if (nextErrors.members || nextErrors.content) return;
    onSubmit({
      userIds: selected,
      content: content.trim(),
      deadline: deadline || undefined,
    });
  };

  const renderMemberOption = (member: IssueMember) => {
    const isChecked = selected.includes(member.userId);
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
          {isDisabled ? (
            <span className="text-xs">답변 완료</span>
          ) : (
            member.alreadyRequested && (
              <span className="text-xs text-fg-muted">답변 기다리는 중</span>
            )
          )}
        </label>
      </li>
    );
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={requestClose}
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
            {visibleChips.map((member) => {
              const isSelected = selected.includes(member.userId);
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
                  {/* 직무가 없으면 빈 칸 간격이 남아 이름이 왼쪽으로 쏠리므로 안 그림 */}
                  {memberJobLabel(member) && (
                    <span
                      className={cn(
                        'text-xs',
                        isSelected ? 'text-white/70' : 'text-fg-muted',
                      )}
                    >
                      {memberJobLabel(member)}
                    </span>
                  )}
                  {isSelected && isRecommended(member) && (
                    <span className="rounded bg-white/20 px-1 text-[11px]">
                      추천
                    </span>
                  )}
                </button>
              );
            })}
            {hiddenChipCount > 0 && (
              <button
                type="button"
                aria-expanded={false}
                onClick={() => setIsChipsExpanded(true)}
                className={CHIP_TOGGLE_CLASS}
              >
                +{hiddenChipCount}명 더보기
              </button>
            )}
            {isChipsExpanded && chips.length > COLLAPSED_CHIP_COUNT && (
              <button
                type="button"
                aria-expanded
                onClick={() => setIsChipsExpanded(false)}
                className={CHIP_TOGGLE_CLASS}
              >
                접기
              </button>
            )}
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
          placeholder="어떤 의견이 필요한지 적어 주세요"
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
            onChange={(value) => setDeadline(value)}
          />
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="secondary" size="lg" onClick={requestClose}>
            취소
          </Button>
          <Button size="lg" isLoading={isSubmitting} onClick={handleSubmit}>
            요청 보내기
          </Button>
        </div>
      </Modal>
      <ConfirmDialog
        isOpen={isConfirmOpen}
        title="작성 중인 내용을 삭제할까요?"
        description="지금까지 작성한 내용은 저장되지 않아요."
        type="danger"
        confirmLabel="삭제"
        cancelLabel="계속 쓰기"
        onConfirm={() => {
          setIsConfirmOpen(false);
          onClose();
        }}
        onCancel={() => setIsConfirmOpen(false)}
      />
    </>
  );
};

export default OpinionRequestModal;
