import NumberBadge from '@/components/ui/NumberBadge';
import IssueTypeIcon from '@/components/review/IssueTypeIcon';
import { CONFLICT_TYPE_LABEL } from '@/components/review/reviewLabels';
import SegmentedControl from '@/components/ui/SegmentedControl';
import { cn } from '@/lib/cn';

import type { ReviewIssue } from '@/mocks/review';
import type { Field } from '@/types/code';

export type IssueStatusTab = 'OPEN' | 'RESOLVED' | 'ALL';

export type IssueListItem = Pick<
  ReviewIssue,
  | 'no'
  | 'issueId'
  | 'type'
  | 'title'
  | 'summary'
  | 'section'
  | 'isSevere'
  | 'isResolved'
> & {
  // 걸린 요구사항들의 분야
  fields: Field[];
};

interface IssueListProps {
  // 고른 분야 기준 문제 수 (진행 바 · 탭 숫자)
  progress: { open: number; resolved: number; total: number };
  // 탭 · 이슈 유형까지 거른 목록
  visibleIssues: IssueListItem[];
  statusTab: IssueStatusTab;
  activeIssueNo: number | null;
  hiddenCount: number;
  onStatusTabChange: (tab: IssueStatusTab) => void;
  onIssueHover: (no: number | null) => void;
  onIssueSelect: (no: number) => void;
  onShowAll: () => void;
}

// 04b 오른쪽 패널: 확인할 문제 목록 (심각도 높은 순 → 문서 순)
const IssueList = ({
  progress,
  visibleIssues,
  statusTab,
  activeIssueNo,
  hiddenCount,
  onStatusTabChange,
  onIssueHover,
  onIssueSelect,
  onShowAll,
}: IssueListProps) => {
  const { open: openCount, resolved: resolvedCount, total } = progress;
  const percent = total === 0 ? 0 : Math.round((resolvedCount / total) * 100);

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-1.5">
        <div
          role="progressbar"
          aria-label="문제 해결 진행률"
          aria-valuenow={percent}
          aria-valuemin={0}
          aria-valuemax={100}
          className="h-1.5 w-full overflow-hidden rounded-[3px] bg-track"
        >
          <div
            className="h-full rounded-[3px] bg-primary"
            style={{ width: `${percent}%` }}
          />
        </div>
        <p className="text-xs leading-normal text-fg-sub">
          {total}개 중 {resolvedCount}개 해결
        </p>
      </div>

      <SegmentedControl
        label="문제 상태"
        isFull
        value={statusTab}
        onChange={onStatusTabChange}
        options={[
          { value: 'OPEN', label: `미해결 ${openCount}` },
          { value: 'RESOLVED', label: `해결 ${resolvedCount}` },
          { value: 'ALL', label: `전체 ${total}` },
        ]}
      />

      {visibleIssues.length === 0 ? (
        <p className="border-t border-line py-6 text-center text-[13px] leading-normal text-fg-sub">
          {statusTab === 'RESOLVED'
            ? '아직 해결한 문제가 없어요'
            : '확인할 문제가 없어요'}
        </p>
      ) : (
        <ul className="flex flex-col">
          {visibleIssues.map((issue) => (
            <li key={issue.no} className="border-t border-line py-px">
              <button
                type="button"
                onClick={() => onIssueSelect(issue.no)}
                onMouseEnter={() => onIssueHover(issue.no)}
                onMouseLeave={() => onIssueHover(null)}
                onFocus={() => onIssueHover(issue.no)}
                onBlur={() => onIssueHover(null)}
                className={cn(
                  'flex w-full cursor-pointer items-start gap-2 rounded-lg px-2 py-3 text-left leading-normal',
                  activeIssueNo === issue.no && 'bg-fill',
                  issue.isResolved && 'opacity-60',
                )}
              >
                <NumberBadge no={issue.no} className="mt-0.5" />
                <IssueTypeIcon type={issue.type} className="mt-px" />
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="text-sm font-medium">{issue.title}</span>
                  <span className="text-[13px] text-fg-strong">
                    {issue.summary}
                  </span>
                  <span className="text-xs text-fg-sub">
                    {CONFLICT_TYPE_LABEL[issue.type]} · {issue.section}
                    {issue.isSevere && (
                      <>
                        {' · '}
                        <span className="text-danger">심각도 높음</span>
                      </>
                    )}
                    {issue.isResolved && ' · 해결'}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {hiddenCount > 0 && (
        <p className="text-xs leading-normal text-fg-sub">
          다른 담당 문제 {hiddenCount}개 숨김
          <button
            type="button"
            onClick={onShowAll}
            className="ml-2 cursor-pointer font-medium text-primary"
          >
            전체 보기
          </button>
        </p>
      )}
    </div>
  );
};

export default IssueList;
