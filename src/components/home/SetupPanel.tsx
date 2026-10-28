import { useId } from 'react';

import Button from '@/components/ui/Button';
import { cn } from '@/lib/cn';

export interface SetupStep {
  key: string;
  title: string;
  description: string;
  isDone: boolean;
  actionLabel: string;
  onAction: () => void;
}

interface SetupPanelProps {
  steps: SetupStep[];
}

// 02a · 02b 시작하기 목록. 다 끝나면 홈에서 빠지고 02c로 바뀜
const SetupPanel = ({ steps }: SetupPanelProps) => {
  const titleId = useId();
  const doneCount = steps.filter((step) => step.isDone).length;

  return (
    <section
      aria-labelledby={titleId}
      className="flex w-full max-w-[760px] flex-col rounded-xl bg-subtle px-5 py-2"
    >
      <div className="flex items-center py-3 leading-normal">
        <h2 id={titleId} className="flex-1 text-[15px] font-semibold">
          시작하기
        </h2>
        <p className="text-[13px] text-fg-sub">
          {steps.length}개 중 {doneCount}개
        </p>
      </div>
      <ul>
        {steps.map((step) => (
          <li
            key={step.key}
            className="flex items-center gap-3.5 border-t border-line py-3.5"
          >
            <span
              className={cn(
                'flex size-[22px] shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                step.isDone
                  ? 'bg-dark text-white'
                  : 'border border-border-strong bg-surface',
              )}
            >
              {step.isDone && <span aria-hidden="true">✓</span>}
              <span className="sr-only">{step.isDone ? '완료' : '남음'}</span>
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5 leading-normal">
              <p
                className={cn(
                  'text-[15px] font-medium',
                  step.isDone && 'text-fg-muted line-through',
                )}
              >
                {step.title}
              </p>
              <p className="truncate text-[13px] text-fg-sub">
                {step.description}
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="h-auto px-3.5 py-[9px]"
              onClick={step.onAction}
            >
              {step.actionLabel}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
};

export default SetupPanel;
