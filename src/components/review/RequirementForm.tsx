import { useEffect, useId, useState } from 'react';

import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { useRequirementPrecheck } from '@/features/requirement/hooks';
import { diffText } from '@/lib/textDiff';
import { REVIEW_FIELD_LABEL } from '@/mocks/review';

import type { ReviewField, ReviewSentence } from '@/mocks/review';

export interface RequirementDraft {
  text: string;
  reason: string;
  fields: ReviewField[];
}

interface RequirementFormProps {
  // add: 기획 직무가 요구사항을 바로 추가 (04e) / propose: 그 외 팀원이 이슈로 제안
  mode: 'add' | 'propose';
  // 사전 충돌 검사(REQ-05)를 할 프로젝트 (요구사항 추가일 때만)
  projectId?: number;
  sentence: ReviewSentence;
  // 되돌리기로 다시 열 때 작성하던 내용
  initialDraft?: RequirementDraft;
  onCancel: () => void;
  onSubmit: (draft: RequirementDraft) => void;
  // 부딪히는 요구사항(R-번호)을 원문에서 보여 줌
  onRequirementShow: (label: string) => void;
  isSubmitting?: boolean;
}

// 입력을 멈추고 이만큼 지나면 사전 충돌 검사
const PRECHECK_DELAY_MS = 1500;

const FIELDS = Object.keys(REVIEW_FIELD_LABEL) as ReviewField[];
const LABEL_CLASS = 'text-[13px] leading-normal font-medium';

const RequirementForm = ({
  mode,
  projectId,
  sentence,
  initialDraft,
  onCancel,
  onSubmit,
  onRequirementShow,
  isSubmitting = false,
}: RequirementFormProps) => {
  const textId = useId();
  const [text, setText] = useState(initialDraft?.text ?? sentence.text);
  const [reason, setReason] = useState(initialDraft?.reason ?? '');
  // 담당 태그는 AI가 문장을 보고 미리 고른 값 (지금은 문장의 분야)
  const [fields, setFields] = useState<ReviewField[]>(
    initialDraft?.fields ?? sentence.fields,
  );
  const [checkedText, setCheckedText] = useState(text);

  const isChanged = text.trim() !== sentence.text;
  // 입력을 멈추고 잠시 뒤에 사전 충돌 검사 (요구사항 추가일 때만)
  useEffect(() => {
    if (mode !== 'add') return;
    const timer = window.setTimeout(
      () => setCheckedText(text),
      PRECHECK_DELAY_MS,
    );
    return () => window.clearTimeout(timer);
  }, [mode, text]);

  // 바꾼 문장만 검사. 검사가 실패하면(AI 오류) 막지 않고 추가할 때 서버가 다시 봄
  const precheckQuery = useRequirementPrecheck(
    mode === 'add' ? projectId : undefined,
    isChanged ? checkedText.trim() : '',
  );
  const conflict =
    isChanged && precheckQuery.data?.conflict && precheckQuery.data.with
      ? { with: precheckQuery.data.with, reason: precheckQuery.data.reason }
      : null;
  const isChecking =
    mode === 'add' &&
    isChanged &&
    (checkedText !== text || precheckQuery.isFetching);
  const canSubmit =
    isChanged &&
    Boolean(reason.trim()) &&
    fields.length > 0 &&
    !conflict &&
    !isChecking;

  const toggleField = (field: ReviewField) =>
    setFields((prev) =>
      prev.includes(field)
        ? prev.filter((item) => item !== field)
        : [...prev, field],
    );

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        if (canSubmit)
          onSubmit({ text: text.trim(), reason: reason.trim(), fields });
      }}
      className="flex flex-col gap-3.5"
    >
      <h2 className="text-[15px] leading-normal font-semibold">
        {mode === 'add' ? '요구사항 추가' : '요구사항 제안'}
      </h2>

      <div className="flex flex-col gap-1.5">
        <p className={LABEL_CLASS}>원래 문장</p>
        <p className="rounded-lg bg-fill px-3 py-2 text-[13px] leading-normal">
          {sentence.requirementLabel && `${sentence.requirementLabel} `}
          {sentence.text}
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor={textId} className={LABEL_CLASS}>
          제안 문장
        </label>
        <textarea
          id={textId}
          required
          value={text}
          onChange={(event) => setText(event.target.value)}
          className="h-22 w-full resize-none rounded-lg border border-transparent bg-fill px-3 py-2.5 text-sm leading-normal outline-none focus:border-primary focus:ring-[0.5px] focus:ring-primary"
        />
      </div>

      {isChanged && (
        <div className="flex flex-col gap-1 leading-normal">
          <p className="text-xs font-medium text-fg-sub">바뀌는 부분</p>
          <p className="text-[13px]">
            {diffText(sentence.text, text.trim()).map((part, index) => (
              <span
                key={`${index}-${part.type}`}
                className={cn(
                  part.type === 'removed' && 'text-fg-muted line-through',
                  part.type === 'added' && 'font-medium text-success',
                )}
              >
                {part.text}
              </span>
            ))}
          </p>
        </div>
      )}

      <Input
        variant="filled"
        label="이유"
        isRequired
        required
        placeholder="바꾸려는 이유를 적어 주세요"
        value={reason}
        onChange={(event) => setReason(event.target.value)}
      />

      <div className="flex flex-col gap-1.5">
        <p className={LABEL_CLASS}>담당 태그</p>
        <div className="flex gap-2">
          {FIELDS.map((field) => {
            const isSelected = fields.includes(field);
            return (
              <button
                key={field}
                type="button"
                aria-pressed={isSelected}
                onClick={() => toggleField(field)}
                className={cn(
                  'h-8 cursor-pointer rounded-lg px-3 text-[13px] leading-normal',
                  isSelected
                    ? 'bg-dark font-medium text-white'
                    : 'bg-secondary text-fg-sub',
                )}
              >
                {REVIEW_FIELD_LABEL[field]}
              </button>
            );
          })}
        </div>
      </div>

      {conflict && (
        <div
          role="alert"
          className="flex flex-col gap-2 rounded-lg bg-conflict-soft px-3.5 py-3 leading-normal"
        >
          <p className="flex items-center gap-1.5 text-[13px] font-semibold text-conflict">
            <span
              aria-hidden="true"
              className="flex size-5 items-center justify-center rounded-[5px] bg-surface text-xs"
            >
              ↔
            </span>
            다른 요구사항과 부딪혀요
          </p>
          <p className="rounded-md bg-surface px-2.5 py-2 text-[13px]">
            {conflict.with.label} {conflict.with.text}
          </p>
          <p className="text-[13px] text-fg-sub">{conflict.reason}</p>
          <Button
            variant="text"
            size="sm"
            className="self-start px-3"
            onClick={() => onRequirementShow(conflict.with.label)}
          >
            원문에서 {conflict.with.label} 보기 ›
          </Button>
        </div>
      )}

      <div className="flex justify-end gap-2">
        <Button variant="secondary" size="lg" onClick={onCancel}>
          취소
        </Button>
        <Button
          type="submit"
          size="lg"
          disabled={!canSubmit}
          isLoading={isSubmitting}
        >
          {mode === 'add' ? '추가' : '제안 올리기'}
        </Button>
      </div>
    </form>
  );
};

export default RequirementForm;
