import { SECTION_HEAD, STATUS } from '@/components/issue/issueLabels';
import { cn } from '@/lib/cn';
import { formatMonthDay, toSeoulDate } from '@/lib/date';

import type { IssueDetail } from '@/features/issue/types';
import RefText from '@/components/common/RefText';

interface DecisionSummaryProps {
  status: IssueDetail['status'];
  decision: NonNullable<IssueDetail['decision']>;
  // 요구사항이 걸린 이슈 (문장 그대로 승인이면 바꾼 문장 "없음")
  hasRequirements: boolean;
}

const ROW_LABEL = 'text-xs text-fg-sub';

// 결과는 글자 색으로만 (승인 · 반영 파랑, 반려 빨강, 보류 · 종료 회색)
const RESULT_COLOR = {
  green: 'text-primary',
  red: 'text-danger',
  gray: 'text-fg-sub',
} as const;

// 09b 오른쪽 칸의 결정 내용 (결과 · 누가 언제 · 사유 · 바꾼 문장 · 고른 선택지)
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
  const resultColor =
    RESULT_COLOR[color === 'green' || color === 'red' ? color : 'gray'];

  return (
    <section
      aria-labelledby="decision-summary-title"
      className="flex flex-col gap-3 leading-normal"
    >
      <h2 id="decision-summary-title" className={SECTION_HEAD}>
        {status === 'HELD' ? '지난 결정' : '결정 결과'}
      </h2>
      <div className="flex flex-col gap-0.5">
        <p className={cn('text-lg font-semibold', resultColor)}>{label}</p>
        <p className="flex gap-2 text-xs text-fg-sub">
          <span>{decision.decidedBy}</span>
          <span>{formatMonthDay(toSeoulDate(decision.decidedAt))}</span>
        </p>
      </div>

      <p className="text-sm whitespace-pre-wrap">
        {decision.reason || '사유 없음'}
      </p>

      {decision.changes.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className={ROW_LABEL}>바꾼 문장</span>
          <ul className="flex flex-col gap-2">
            {decision.changes.map((change) => (
              <li
                key={change.label}
                className="flex flex-col gap-1 rounded-lg border border-line bg-surface px-3 py-2.5 text-[13px]"
              >
                <span className="text-xs text-fg-sub">{change.label}</span>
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

      {isKept && <p className="text-[13px] text-fg-sub">바꾼 문장 없음</p>}

      {decision.appliedVersion && (
        <p className="text-[13px]">
          <span className={cn(ROW_LABEL, 'mr-2')}>반영 버전</span>
          {decision.appliedVersion}
        </p>
      )}

      {decision.option && (
        <p className="text-[13px]">
          <span className={cn(ROW_LABEL, 'mr-2')}>고른 선택지</span>
          <span className="mr-1.5 font-medium">{decision.option.label}</span>
          <RefText text={decision.option.title} />
        </p>
      )}
    </section>
  );
};

export default DecisionSummary;
