import type { ReactNode } from 'react';

import {
  ISSUE_TYPE_LABEL,
  SOURCE_LABEL,
  STATUS,
  memberOptionLabel,
} from '@/components/issue/issueLabels';
import Select from '@/components/ui/Select';
import StatusDot from '@/components/ui/StatusDot';
import { addDaysFromToday, daysUntil, formatMonthDay } from '@/lib/date';

import type {
  IssueDetail,
  IssueType,
  IssueUpdateRequest,
} from '@/features/issue/types';
import type { TeamMember } from '@/features/team/types';

interface IssueInfoPanelProps {
  issue: IssueDetail;
  // 관리자: 요청한 의견 n/m · 관리자 아닌 멤버: 내 답변
  opinionRow?: { label: string; value: ReactNode };
  // 관리자 · 결정 전이면 담당자 · 기한 · 타입을 바꿀 수 있음 (ISS-04). 없으면 읽기만
  edit?: {
    members: TeamMember[];
    isSaving: boolean;
    onChange: (request: IssueUpdateRequest) => void;
  };
}

// 결정 기한은 오늘(서울)부터 2주 안에서 고름. 지금 기한이 그 밖이면 맨 앞에 둠
const DEADLINE_DAYS = 14;

const Row = ({ label, children }: { label: string; children: ReactNode }) => (
  <div className="flex items-center gap-3 text-[13px] leading-normal">
    <dt className="w-[100px] shrink-0 text-fg-sub">{label}</dt>
    <dd className="min-w-0 flex-1">{children}</dd>
  </div>
);

const formatDeadline = (deadline: string) =>
  `${formatMonthDay(deadline)}${daysUntil(deadline) === 0 ? ' (오늘)' : ''}`;

// 09b · 09h 오른쪽 정보 패널
const IssueInfoPanel = ({ issue, opinionRow, edit }: IssueInfoPanelProps) => {
  const blockedCount = issue.blockedTasks.length;

  const deadlineOptions = Array.from({ length: DEADLINE_DAYS + 1 }, (_, day) =>
    addDaysFromToday(day),
  );
  if (issue.deadline && !deadlineOptions.includes(issue.deadline)) {
    deadlineOptions.unshift(issue.deadline);
  }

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
        <Row label="타입">
          {edit ? (
            <Select
              aria-label="타입"
              value={issue.issueType}
              disabled={edit.isSaving}
              options={(Object.keys(ISSUE_TYPE_LABEL) as IssueType[]).map(
                (value) => ({ value, label: ISSUE_TYPE_LABEL[value] }),
              )}
              onChange={(event) =>
                edit.onChange({ issueType: event.target.value as IssueType })
              }
            />
          ) : (
            ISSUE_TYPE_LABEL[issue.issueType]
          )}
        </Row>
        <Row label="담당자">
          {edit ? (
            <Select
              aria-label="담당자"
              value={issue.assignee ? String(issue.assignee.userId) : ''}
              disabled={edit.isSaving}
              options={[
                // 담당자를 비울 수는 없어서, 없을 때만 보이는 칸
                ...(issue.assignee ? [] : [{ value: '', label: '없음' }]),
                // 팀원 목록을 불러오는 중이거나 팀을 나간 담당자도 그대로 보이게
                ...(issue.assignee &&
                !edit.members.some(
                  (member) => member.userId === issue.assignee?.userId,
                )
                  ? [
                      {
                        value: String(issue.assignee.userId),
                        label: issue.assignee.name,
                      },
                    ]
                  : []),
                ...edit.members.map((member) => ({
                  value: String(member.userId),
                  label: memberOptionLabel(member),
                })),
              ]}
              onChange={(event) =>
                event.target.value &&
                edit.onChange({ assigneeId: Number(event.target.value) })
              }
            />
          ) : (
            (issue.assignee?.name ?? '없음')
          )}
        </Row>
        <Row label="결정 기한">
          {edit ? (
            <Select
              aria-label="결정 기한"
              value={issue.deadline ?? ''}
              disabled={edit.isSaving}
              options={[
                // 기한은 정한 뒤 비울 수 없어서, 없을 때만 보이는 칸
                ...(issue.deadline ? [] : [{ value: '', label: '미정' }]),
                ...deadlineOptions.map((date) => ({
                  value: date,
                  label: formatDeadline(date),
                })),
              ]}
              onChange={(event) =>
                event.target.value &&
                edit.onChange({ deadline: event.target.value })
              }
            />
          ) : issue.deadline ? (
            formatDeadline(issue.deadline)
          ) : (
            '미정'
          )}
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
