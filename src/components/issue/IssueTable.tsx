import type { KeyboardEvent, ReactNode } from 'react';

import {
  DETECT_TYPE,
  ISSUE_TYPE_LABEL,
  SEVERITY,
  STATUS,
  formatDDay,
  requesterLabel,
  toConflictType,
} from '@/components/issue/issueLabels';
import StatusDot from '@/components/ui/StatusDot';

import type { IssueListItem, IssueStatus } from '@/features/issue/types';

interface IssueTableProps {
  issues: IssueListItem[];
  onSelect: (id: number) => void;
  // 목록이 비었을 때 표 안에 보여줄 내용
  empty?: ReactNode;
}

// 결정 전 상태 (기한이 의미 있는 상태)
const OPEN_STATUSES: IssueStatus[] = ['DISCUSSION', 'REQUESTING', 'HELD'];

const HEAD_CLASS = 'px-2 py-3 text-[13px] font-normal text-fg-sub';
const CELL_CLASS = 'px-2 py-3.5 text-center';

// 09a · 09g 이슈 목록 표
const IssueTable = ({ issues, onSelect, empty }: IssueTableProps) => {
  const handleKeyDown = (
    event: KeyboardEvent<HTMLTableRowElement>,
    id: number,
  ) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onSelect(id);
  };

  return (
    <table className="w-full table-fixed border-collapse text-[13px] leading-normal">
      <colgroup>
        <col className="w-16" />
        <col />
        <col className="w-[72px]" />
        <col className="w-[128px]" />
        <col className="w-[80px]" />
        <col className="w-[96px]" />
        <col className="w-[84px]" />
        <col className="w-[88px]" />
        <col className="w-[92px]" />
      </colgroup>
      <thead>
        <tr className="border-b border-line">
          <th className={HEAD_CLASS}>번호</th>
          <th className={`${HEAD_CLASS} text-left`}>제목</th>
          <th className={HEAD_CLASS}>타입</th>
          <th className={HEAD_CLASS}>유형</th>
          <th className={HEAD_CLASS}>심각도</th>
          <th className={HEAD_CLASS}>상태</th>
          <th className={HEAD_CLASS}>담당자</th>
          <th className={HEAD_CLASS}>요청자</th>
          <th className={HEAD_CLASS}>결정 기한</th>
        </tr>
      </thead>
      <tbody>
        {issues.length === 0 && empty ? (
          <tr>
            <td colSpan={9}>{empty}</td>
          </tr>
        ) : (
          issues.map((issue) => {
            const detectType = toConflictType(issue.detectType);
            return (
              <tr
                key={issue.issueId}
                tabIndex={0}
                aria-label={`${issue.label} ${issue.title}`}
                onClick={() => onSelect(issue.issueId)}
                onKeyDown={(event) => handleKeyDown(event, issue.issueId)}
                className="cursor-pointer border-b border-line hover:bg-subtle focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary"
              >
                <td className={CELL_CLASS}>{issue.label}</td>
                <td className="truncate px-2 py-3.5">{issue.title}</td>
                <td className={CELL_CLASS}>
                  {ISSUE_TYPE_LABEL[issue.issueType]}
                </td>
                <td className={CELL_CLASS}>
                  {detectType ? (
                    <StatusDot
                      color={DETECT_TYPE[detectType].color}
                      label={DETECT_TYPE[detectType].label}
                    />
                  ) : (
                    '-'
                  )}
                </td>
                <td className={CELL_CLASS}>
                  {issue.severity ? (
                    <StatusDot
                      color={SEVERITY[issue.severity].color}
                      label={SEVERITY[issue.severity].label}
                    />
                  ) : (
                    '-'
                  )}
                </td>
                <td className={CELL_CLASS}>
                  <StatusDot
                    color={STATUS[issue.status].color}
                    label={STATUS[issue.status].label}
                  />
                </td>
                <td className={CELL_CLASS}>{issue.assignee?.name ?? '-'}</td>
                <td className={CELL_CLASS}>{requesterLabel(issue)}</td>
                <td className={CELL_CLASS}>
                  {/* 결정된 이슈는 기한 없음 · 오늘 마감 · 기한 지남만 강조 */}
                  {!OPEN_STATUSES.includes(issue.status) ? (
                    '-'
                  ) : issue.dDay !== null && issue.dDay <= 0 ? (
                    <span className="rounded bg-conflict px-2 py-0.5 text-xs font-medium text-on-status">
                      {formatDDay(issue.dDay)}
                    </span>
                  ) : (
                    formatDDay(issue.dDay)
                  )}
                </td>
              </tr>
            );
          })
        )}
      </tbody>
    </table>
  );
};

export default IssueTable;
