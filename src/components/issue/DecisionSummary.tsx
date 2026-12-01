import { STATUS } from '@/components/issue/issueLabels';
import { cn } from '@/lib/cn';
import { formatMonthDay, toSeoulDate } from '@/lib/date';

import type { IssueDetail } from '@/features/issue/types';

interface DecisionSummaryProps {
  status: IssueDetail['status'];
  decision: NonNullable<IssueDetail['decision']>;
  // 요구사항이 걸린 이슈 (문장 그대로 승인이면 바꾼 문장 "없음")
  hasRequirements: boolean;
}

const ROW_LABEL = 'w-20 shrink-0 text-[13px] text-fg-sub';

// 상자는 하늘색 하나, 결과는 라벨 색으로 (승인 · 반영 파랑, 반려 빨강, 보류 · 종료 회색)
const BADGE = {
  green: 'bg-primary-fill text-on-primary-fill',
  red: 'bg-danger text-on-status',
  gray: 'bg-fg-sub text-on-status',
} as const;

// 09b 결정된 이슈의 결정 내용 (결과 · 사유 · 바꾼 문장 · 고른 선택지)
const DecisionSummary = ({
  status,
  decision,
  hasRequirements,
}: DecisionSummaryProps) => {
  const isKept =
    decision.result === 'APPROVED' &&
    decision.changes.length === 0 &&
    hasRequirements;

  const { color, label } = STATUS[status];
  const badge = BADGE[color === 'green' || color === 'red' ? color : 'gray'];

  return (
    <section
      aria-labelledby="decision-summary-title"
      className="flex flex-col gap-3 rounded-xl border-[1.5px] border-primary/40 bg-primary-soft px-5 py-4 leading-normal"
    >
      <div className="flex flex-wrap items-center gap-2">
        <h2 id="decision-summary-title" className="text-[15px] font-semibold">
          {status === 'HELD' ? '지난 결정' : '결정 결과'}
        </h2>
        <span
          className={cn('rounded-md px-2 py-0.5 text-xs font-semibold', badge)}
        >
          {label}
        </span>
      </div>
      <hr className="border-fg/10" />

      <div className="flex gap-3">
        <span className={ROW_LABEL}>결정한 사람</span>
        <p className="text-sm">{decision.decidedBy}</p>
      </div>

      <div className="flex gap-3">
        <span className={ROW_LABEL}>결정 날짜</span>
        <p className="text-sm">
          {formatMonthDay(toSeoulDate(decision.decidedAt))}
        </p>
      </div>

      <div className="flex gap-3">
        <span className={ROW_LABEL}>사유</span>
        <p className="min-w-0 flex-1 text-sm whitespace-pre-wrap">
          {decision.reason || '사유 없음'}
        </p>
      </div>

      {decision.changes.length > 0 && (
        <div className="flex gap-3">
          <span className={ROW_LABEL}>바꾼 문장</span>
          <ul className="flex min-w-0 flex-1 flex-col gap-2">
            {decision.changes.map((change) => (
              <li
                key={change.label}
                className="flex flex-col items-start gap-1.5 rounded-lg bg-surface px-3 py-2.5 text-[13px]"
              >
                <span className="rounded-md bg-primary-soft px-1.5 py-0.5 text-xs font-semibold text-primary">
                  {change.label}
                </span>
                <p className="text-fg-sub line-through">{change.beforeText}</p>
                <p>
                  <span className="mr-2 text-fg-sub">→</span>
                  {change.afterText}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}

      {isKept && (
        <div className="flex gap-3">
          <span className={ROW_LABEL}>바꾼 문장</span>
          <p className="text-[13px] text-fg-sub">없음</p>
        </div>
      )}

      {decision.appliedVersion && (
        <div className="flex gap-3">
          <span className={ROW_LABEL}>반영 버전</span>
          <p className="text-sm">{decision.appliedVersion}</p>
        </div>
      )}

      {decision.option && (
        <div className="flex gap-3">
          <span className={ROW_LABEL}>고른 선택지</span>
          <p className="text-[13px]">
            <span className="mr-2 font-medium">{decision.option.label}</span>
            {decision.option.title}
          </p>
        </div>
      )}
    </section>
  );
};

export default DecisionSummary;
