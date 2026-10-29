import type { ReactNode } from 'react';

import { SOURCE_LABEL, STATUS } from '@/components/issue/issueLabels';
import StatusDot from '@/components/ui/StatusDot';

import type { IssueDetail } from '@/mocks/issue';

interface IssueInfoPanelProps {
  issue: IssueDetail;
  // 관리자: 요청한 의견 n/m · 관리자 아닌 멤버: 내 답변
  opinionRow?: { label: string; value: ReactNode };
}

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex gap-3 text-[13px] leading-normal">
    <dt className="w-[100px] shrink-0 text-fg-sub">{label}</dt>
    <dd className="min-w-0 flex-1">{children}</dd>
  </div>
);

// 09b · 09h 오른쪽 정보 패널
const IssueInfoPanel = ({ issue, opinionRow }: IssueInfoPanelProps) => {
  const blockedCount = issue.blockedTasks.length;

  return (
    <aside
      aria-label="이슈 정보"
      className="flex flex-col gap-3.5 rounded-xl bg-subtle p-5"
    >
      <dl className="flex flex-col gap-3.5">
        <Row label="상태">
          <StatusDot
            color={STATUS[issue.status].color}
            label={STATUS[issue.status].label}
          />
        </Row>
        <Row label="출처">{SOURCE_LABEL[issue.source]}</Row>
        <Row label="담당자">{issue.assignee}</Row>
        <Row label="결정 기한">
          {issue.deadline
            ? `${issue.deadline}${issue.dDay === 0 ? ' (오늘)' : ''}`
            : '미정'}
        </Row>
        <Row label="막힌 태스크">
          {blockedCount > 0
            ? `${blockedCount}개 · ${issue.blockedTasks.join(', ')}`
            : '없음'}
        </Row>
        {opinionRow && <Row label={opinionRow.label}>{opinionRow.value}</Row>}
      </dl>
      {blockedCount > 0 && (
        <p className="border-t border-line pt-3.5 text-xs leading-normal font-medium text-conflict">
          결정이 늦어지면 태스크 {blockedCount}개가 시작하지 못해요
        </p>
      )}
    </aside>
  );
};

export default IssueInfoPanel;
