import type { ReactNode } from 'react';

import { formatMonthDay } from '@/lib/date';
import { cn } from '@/lib/cn';

import type { IssueOpinionRequest } from '@/features/issue/types';

interface OpinionRequestListProps {
  requests: IssueOpinionRequest[];
  // 요청 바로 아래에 붙일 그 요청에 대한 답 (없으면 비움)
  renderAnswers: (opinionRequestId: number) => ReactNode;
}

const answeredCount = (request: IssueOpinionRequest) =>
  request.recipients.filter((recipient) => recipient.answered).length;

// 의견 스레드: 요청(누가 무엇을 물었는지 · 요청 대상마다 답했는지) 아래에 그 요청의 답 (팀 멤버 누구나)
const OpinionRequestList = ({
  requests,
  renderAnswers,
}: OpinionRequestListProps) => (
  <ul aria-label="의견 요청" className="flex flex-col gap-6">
    {requests.map((request) => (
      <li key={request.opinionRequestId} className="flex flex-col gap-3">
        <div className="flex flex-col gap-2 rounded-[10px] bg-subtle px-4 py-3 text-[13px] leading-normal">
          <p className="text-xs text-fg-sub">
            <span className="font-semibold text-fg">{request.requestedBy}</span>{' '}
            님이 요청 · {formatMonthDay(request.requestedAt.slice(0, 10))}
          </p>
          <p className="whitespace-pre-line">{request.content}</p>
          {/* 요청 대상: 칸 이름을 붙여 요청한 사람과 헷갈리지 않게. 답했으면 ✓, 아직이면 흐리게 */}
          <div className="flex items-center gap-3 border-t border-line pt-2 text-xs">
            <span className="shrink-0 text-fg-sub">요청 대상</span>
            <ul className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
              {request.recipients.map((recipient) => (
                <li
                  key={recipient.userId}
                  className={cn(
                    'flex items-center gap-1',
                    recipient.answered
                      ? 'font-medium text-fg'
                      : 'text-fg-faint',
                  )}
                >
                  {recipient.name}
                  {recipient.answered && (
                    <span aria-hidden="true" className="text-primary">
                      ✓
                    </span>
                  )}
                  <span className="sr-only">
                    {recipient.answered ? '답변 완료' : '답변 전'}
                  </span>
                </li>
              ))}
            </ul>
            <span className="shrink-0 text-fg-sub">
              {request.recipients.length}명 중 {answeredCount(request)}명 답변
            </span>
          </div>
        </div>
        {/* 답은 요청 왼쪽 선에 이어 들여 씀 */}
        <div className="ml-4 border-l-2 border-line pl-4 empty:hidden">
          {renderAnswers(request.opinionRequestId)}
        </div>
      </li>
    ))}
  </ul>
);

export default OpinionRequestList;
