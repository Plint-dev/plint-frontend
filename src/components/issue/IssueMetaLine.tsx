import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Dropdown from '@/components/ui/Dropdown';
import DropdownItem from '@/components/ui/DropdownItem';
import { memberOptionLabel } from '@/components/issue/issueLabels';
import { cn } from '@/lib/cn';
import { addDaysFromToday, daysUntil, formatMonthDay } from '@/lib/date';

import type { IssueDetail, IssueUpdateRequest } from '@/features/issue/types';
import type { TeamMember } from '@/features/team/types';

interface IssueMetaLineProps {
  issue: IssueDetail;
  // 결정 전이면 마감 · 기다리는 태스크를 보여 줌
  isPending: boolean;
  // 관리자 · 결정 전이면 담당자 · 결정 기한을 눌러 바꿈 (ISS-04). 없으면 읽기만
  edit?: {
    members: TeamMember[];
    isSaving: boolean;
    onChange: (request: IssueUpdateRequest) => void;
  };
}

// 결정 기한은 오늘(서울)부터 2주 안에서 고름. 지금 기한이 그 밖이면 맨 앞에 둠
const DEADLINE_DAYS = 14;

// 이름표 + 값 한 칸. 바꿀 수 있으면 테두리 있는 버튼, 아니면 글자만
const FIELD =
  'inline-flex h-8 items-center gap-2 rounded-md px-2.5 text-[13px] leading-none';
const EDIT_TRIGGER = cn(
  FIELD,
  'cursor-pointer border border-line bg-surface hover:border-border-strong hover:bg-subtle disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
);
const FIELD_LABEL = 'text-xs text-fg-sub';

const deadlineText = (deadline: string | null) => {
  if (!deadline) return { text: '미정', isUrgent: false };
  const dDay = daysUntil(deadline);
  const date = formatMonthDay(deadline);
  if (dDay < 0) return { text: `${date} 기한 지남`, isUrgent: true };
  if (dDay === 0) return { text: `${date} 오늘 마감`, isUrgent: true };
  return { text: date, isUrgent: false };
};

// 09b 제목 아래 한 줄: 언제까지 · 왜 지금 · 누가 (나머지 정보는 상세에서 뺌)
const IssueMetaLine = ({ issue, isPending, edit }: IssueMetaLineProps) => {
  const blockedCount = issue.blockedTasks.length;
  const deadline = deadlineText(issue.deadline);
  const assigneeName = issue.assignee?.name ?? '없음';

  const deadlineOptions = Array.from({ length: DEADLINE_DAYS + 1 }, (_, day) =>
    addDaysFromToday(day),
  );
  if (issue.deadline && !deadlineOptions.includes(issue.deadline)) {
    deadlineOptions.unshift(issue.deadline);
  }

  const deadlineNode = (
    <span
      className={cn(
        deadline.isUrgent ? 'font-semibold text-conflict' : 'text-fg',
        !issue.deadline && 'text-fg-sub',
      )}
    >
      {deadline.text}
    </span>
  );
  const arrow = (
    <span className="text-fg-muted">
      <ArrowDownIcon size={10} />
    </span>
  );

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-2 text-sm leading-normal">
      {isPending && (
        <>
          {edit ? (
            <Dropdown
              triggerLabel={`결정 기한, 현재 ${deadline.text}`}
              triggerClassName={EDIT_TRIGGER}
              widthClassName="w-44"
              trigger={
                <>
                  <span className={FIELD_LABEL}>결정 기한</span>
                  {deadlineNode}
                  {arrow}
                </>
              }
            >
              {deadlineOptions.map((date) => (
                <DropdownItem
                  key={date}
                  isSelected={date === issue.deadline}
                  onClick={() =>
                    !edit.isSaving && edit.onChange({ deadline: date })
                  }
                >
                  {formatMonthDay(date)}
                  {daysUntil(date) === 0 && ' (오늘)'}
                </DropdownItem>
              ))}
            </Dropdown>
          ) : (
            <span className={cn(FIELD, 'pl-0')}>
              <span className={FIELD_LABEL}>결정 기한</span>
              {deadlineNode}
            </span>
          )}
        </>
      )}
      {edit ? (
        <Dropdown
          triggerLabel={`담당자, 현재 ${assigneeName}`}
          triggerClassName={EDIT_TRIGGER}
          trigger={
            <>
              <span className={FIELD_LABEL}>담당</span>
              <span className={cn(!issue.assignee && 'text-fg-sub')}>
                {assigneeName}
              </span>
              {arrow}
            </>
          }
        >
          {edit.members.map((member) => (
            <DropdownItem
              key={member.userId}
              isSelected={member.userId === issue.assignee?.userId}
              onClick={() =>
                !edit.isSaving && edit.onChange({ assigneeId: member.userId })
              }
            >
              {memberOptionLabel(member)}
            </DropdownItem>
          ))}
        </Dropdown>
      ) : (
        <span className={cn(FIELD, 'pl-0')}>
          <span className={FIELD_LABEL}>담당</span>
          {assigneeName}
        </span>
      )}
      {isPending && blockedCount > 0 && (
        <span
          title={issue.blockedTasks.join(', ')}
          className="ml-2 text-[13px] text-fg-sub"
        >
          태스크 {blockedCount}개가 이 결정을 기다려요
        </span>
      )}
    </div>
  );
};

export default IssueMetaLine;
