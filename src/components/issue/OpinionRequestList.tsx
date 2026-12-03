import type { ReactNode } from 'react';

import Avatar from '@/components/ui/Avatar';
import { formatMonthDayTime } from '@/lib/date';

import type { IssueOpinionRequest } from '@/features/issue/types';
import RefText from '@/components/common/RefText';

interface OpinionRequestListProps {
  requests: IssueOpinionRequest[];
  // 요청 바로 아래에 붙일 그 요청에 대한 답 (없으면 비움)
  renderAnswers: (opinionRequestId: number) => ReactNode;
}

// 의견 기록: 요청(누가 무엇을 물었는지) 다음에 그 요청의 답을 시간 순으로 (팀 멤버 누구나)
// 답한 사람은 답에서 보이니, 아직 답하지 않은 사람만 요청 아래에 적음
const OpinionRequestList = ({
  requests,
  renderAnswers,
}: OpinionRequestListProps) => (
  <ul aria-label="의견 요청" className="flex flex-col border-t border-line">
    {requests.map((request) => {
      const answers = renderAnswers(request.opinionRequestId);
      const waiting = request.recipients.filter(
        (recipient) => !recipient.answered,
      );
      return (
        <li
          key={request.opinionRequestId}
          className="flex flex-col border-b border-line pb-1"
        >
          <div className="flex gap-3 py-3.5 leading-normal">
            <Avatar
              name={request.requestedBy}
              className="bg-fg text-on-status"
            />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <p className="flex items-center gap-2 text-[13px]">
                <span className="font-semibold">{request.requestedBy}</span>
                <span className="text-xs text-fg-muted">의견 요청</span>
                <span className="text-xs text-fg-muted">
                  {formatMonthDayTime(request.requestedAt)}
                </span>
              </p>
              <p className="text-sm whitespace-pre-line">
                <RefText text={request.content} />
              </p>
              {waiting.length > 0 && (
                <p className="text-xs text-fg-sub">
                  {waiting.map((recipient) => recipient.name).join(', ')} 님이
                  아직 답하지 않았어요
                </p>
              )}
            </div>
          </div>
          {/* 답은 요청 아래로 들여 쓰고 왼쪽 선으로 이어서, 어느 요청의 답인지 보이게 */}
          {answers && (
            <div className="mb-3 ml-3.5 border-l-2 border-line pl-6">
              {answers}
            </div>
          )}
        </li>
      );
    })}
  </ul>
);

export default OpinionRequestList;
