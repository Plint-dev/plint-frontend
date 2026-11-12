import { useId, useState } from 'react';

import Button from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { diffText } from '@/lib/textDiff';

import type { MatchChoice, VersionMatchItem } from '@/features/document/types';

interface NewVersionMatchFormProps {
  check: VersionMatchItem;
  fromLabel: string;
  toLabel: string;
  position: { index: number; total: number };
  isSubmitting: boolean;
  onConfirm: (choice: MatchChoice) => void;
}

// R-번호 뒤 조사. 숫자 끝자리를 읽은 소리에 받침이 있는지로 고름 (일 · 삼 · 육 · 칠 · 팔 · 십)
const withJosa = (label: string, josa: ['이', '가'] | ['은', '는']) =>
  label + (/[2459]$/.test(label) ? josa[1] : josa[0]);

const describe = (label: string, choice: MatchChoice) =>
  choice === 'SAME_EDITED'
    ? `${withJosa(label, ['이', '가'])} 바뀐 것으로 처리해요. 이 문장의 이슈와 태스크가 그대로 이어져요.`
    : `${withJosa(label, ['은', '는'])} 삭제하고 새 문장은 새 번호로 추가해요. ${label}의 열린 이슈는 닫혀요(이력에는 남아요). 태스크는 갱신안에서 정리해요.`;

const MATCH_TITLE: Record<MatchChoice, string> = {
  SAME_EDITED: '같은 문장을 고친 것',
  NEW: '새로 생긴 문장',
};

// 06c 새 버전 확인: 고친 문장인지 새로 생긴 문장인지 고르기
const NewVersionMatchForm = ({
  check,
  fromLabel,
  toLabel,
  position,
  isSubmitting,
  onConfirm,
}: NewVersionMatchFormProps) => {
  // 다시 고르는 항목이면 앞에서 고른 값, 아니면 AI 추천
  const [match, setMatch] = useState<MatchChoice>(
    check.finalChoice ?? check.aiChoice ?? 'SAME_EDITED',
  );
  const name = useId();
  const parts = diffText(check.oldText ?? '', check.newText ?? '', 'word');

  return (
    <div className="flex flex-col gap-5 leading-normal">
      <p className="self-end text-xs text-fg-sub">
        새 버전 확인 {position.index} / {position.total}
      </p>
      <h2 className="text-base font-semibold">
        고친 문장인가요, 새로 생긴 문장인가요?
      </h2>

      <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-1.5 rounded-lg bg-fill px-3 py-3">
          <p className="text-xs text-fg-sub">
            {fromLabel} · {check.label}
          </p>
          <p className="text-sm">
            {parts.map((part, index) =>
              part.type === 'added' ? null : (
                <span
                  key={index}
                  className={cn(
                    part.type === 'removed' && 'text-danger line-through',
                  )}
                >
                  {part.text}
                </span>
              ),
            )}
          </p>
        </div>
        <span aria-hidden="true" className="self-center text-fg-sub">
          ↓
        </span>
        <div className="flex flex-col gap-1.5 rounded-lg bg-warning-soft px-3 py-3">
          <p className="text-xs text-fg-sub">{toLabel}</p>
          <p className="text-sm">
            {parts.map((part, index) =>
              part.type === 'removed' ? null : (
                <span
                  key={index}
                  className={cn(
                    part.type === 'added' && 'font-semibold text-success',
                  )}
                >
                  {part.text}
                </span>
              ),
            )}
          </p>
        </div>
      </div>

      <fieldset className="flex flex-col gap-3.5 border-t border-line pt-5">
        <legend className="sr-only">문장 처리 방법</legend>
        {(['SAME_EDITED', 'NEW'] as const).map((value) => {
          const isSelected = match === value;
          return (
            <label
              key={value}
              className={cn(
                'flex cursor-pointer gap-2.5 rounded-lg px-3.5 py-3.5',
                isSelected
                  ? 'border-[1.5px] border-primary bg-primary-soft'
                  : 'border border-line',
              )}
            >
              <input
                type="radio"
                name={name}
                checked={isSelected}
                onChange={() => setMatch(value)}
                className="mt-0.5 size-[18px] shrink-0 cursor-pointer accent-primary"
              />
              <span className="flex flex-col gap-1">
                <span className="flex items-center gap-1.5 text-sm font-semibold">
                  {MATCH_TITLE[value]}
                  {check.aiChoice === value && (
                    <span className="rounded bg-surface px-1.5 py-0.5 text-[11px] font-medium text-primary">
                      AI 추천
                    </span>
                  )}
                </span>
                <span className="text-xs text-fg-sub">
                  {describe(check.label, value)}
                </span>
              </span>
            </label>
          );
        })}
      </fieldset>

      <Button
        size="sm"
        className="h-10 self-end px-3.5"
        isLoading={isSubmitting}
        onClick={() => onConfirm(match)}
      >
        확인
      </Button>
    </div>
  );
};

export default NewVersionMatchForm;
