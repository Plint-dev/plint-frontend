import { useState } from 'react';

import Button from '@/components/ui/Button';
import { cn } from '@/lib/cn';

import type { VersionMatchItem } from '@/features/document/types';

interface NewVersionBannerProps {
  fromLabel: string;
  toLabel: string;
  checks: VersionMatchItem[];
  activeId: number | null;
  // 다 고르면 확인 마치기 (DOC-13)
  isCompleting: boolean;
  onSelect: (matchId: number) => void;
  onComplete: () => void;
  // 남은 항목을 AI 추천대로 한 번에 확인
  onAcceptAll: () => void;
}

interface CheckItemProps {
  check: VersionMatchItem;
  isActive: boolean;
  onSelect: () => void;
}

const CheckItem = ({ check, isActive, onSelect }: CheckItemProps) => (
  <li>
    <button
      type="button"
      aria-current={isActive || undefined}
      onClick={onSelect}
      className={cn(
        'flex w-full cursor-pointer items-center gap-2.5 rounded-lg border-[1.5px] bg-surface px-3.5 py-2.5 text-left leading-normal',
        isActive ? 'border-primary' : 'border-transparent',
      )}
    >
      <span className="font-mono text-xs text-primary">{check.label}</span>
      <span className="min-w-0 flex-1 truncate text-[13px]">
        {check.newText ?? check.oldText}
      </span>
      <span
        className={cn(
          'text-xs font-medium',
          isActive ? 'text-fg-sub' : 'text-primary',
        )}
      >
        {isActive ? '확인 중' : '확인하기 ›'}
      </span>
    </button>
  </li>
);

// 06b~06d 원문 위 새 버전 확인. 남은 항목을 다 확인해야 원문 검토를 시작할 수 있음
const NewVersionBanner = ({
  fromLabel,
  toLabel,
  checks,
  activeId,
  isCompleting,
  onSelect,
  onComplete,
  onAcceptAll,
}: NewVersionBannerProps) => {
  const [isConfirmedOpen, setIsConfirmedOpen] = useState(false);
  const pendingChecks = checks.filter((check) => check.finalChoice === null);
  const confirmedChecks = checks.filter((check) => check.finalChoice !== null);

  return (
    <section
      aria-label="새 버전 확인"
      className="flex flex-col gap-3 rounded-[10px] bg-warning-soft px-[18px] py-4 leading-normal"
    >
      <div className="flex items-center gap-2">
        <h3 className="flex-1 text-[15px] font-semibold">
          새 버전 확인 {pendingChecks.length}개 남음
        </h3>
        <p className="text-xs font-medium text-warning">
          {fromLabel} → {toLabel}
        </p>
      </div>
      {checks.length > 0 && (
        <div className="flex items-center gap-3">
          <p className="min-w-0 flex-1 text-[13px] text-fg-sub">
            AI가 새 버전을 확인하다가 확실하지 않은 곳이 {checks.length}개
            있어요. 원문 검토를 시작하기 전에 확인해 주세요.
          </p>
          {pendingChecks.length > 0 && (
            <Button
              variant="outline"
              size="sm"
              className="shrink-0"
              isLoading={isCompleting}
              onClick={onAcceptAll}
            >
              AI 추천대로 모두 확인
            </Button>
          )}
        </div>
      )}
      <ul className="flex flex-col gap-2">
        {pendingChecks.map((check) => (
          <CheckItem
            key={check.matchId}
            check={check}
            isActive={check.matchId === activeId}
            onSelect={() => onSelect(check.matchId)}
          />
        ))}
      </ul>
      {pendingChecks.length === 0 && (
        <div className="flex items-center gap-3 rounded-lg bg-surface px-3.5 py-2.5">
          <p className="min-w-0 flex-1 text-[13px]">
            모두 확인했어요. 확인을 마치면 {toLabel} 기준으로 문제를 다시
            찾아요.
          </p>
          <Button size="sm" isLoading={isCompleting} onClick={onComplete}>
            확인 마치기
          </Button>
        </div>
      )}
      {confirmedChecks.length > 0 && (
        <div className="flex flex-col gap-2">
          <button
            type="button"
            aria-expanded={isConfirmedOpen}
            onClick={() => setIsConfirmedOpen((prev) => !prev)}
            className="flex w-fit cursor-pointer items-center gap-1 px-3.5 text-[13px] font-medium text-fg-sub"
          >
            ✓ 확인함 {confirmedChecks.length}
            <span
              aria-hidden="true"
              className={cn(
                'text-[10px] transition-transform',
                isConfirmedOpen && 'rotate-90',
              )}
            >
              ▸
            </span>
          </button>
          {isConfirmedOpen && (
            // 다 끝내기 전에는 확인한 항목도 다시 고를 수 있음
            <ul className="flex flex-col gap-2">
              {confirmedChecks.map((check) => (
                <CheckItem
                  key={check.matchId}
                  check={check}
                  isActive={check.matchId === activeId}
                  onSelect={() => onSelect(check.matchId)}
                />
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
};

export default NewVersionBanner;
