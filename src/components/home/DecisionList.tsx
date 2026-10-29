import { useNavigate } from 'react-router';

import Button from '@/components/ui/Button';
import StatusDot from '@/components/ui/StatusDot';
import { cn } from '@/lib/cn';
import type { HomeDecision } from '@/mocks/home';

interface DecisionListProps {
  decisions: HomeDecision[];
  // setup: 02b (유형 · 심각도) · dashboard: 02c (의견 · 막힌 태스크 · 마감)
  variant: 'setup' | 'dashboard';
  emptyMessage: string;
}

const getMeta = (decision: HomeDecision, variant: 'setup' | 'dashboard') => {
  if (variant === 'setup') {
    return [decision.type, decision.severity, decision.section].join(' · ');
  }
  const opinion = decision.waitingFor
    ? `${decision.waitingFor} 님 의견 기다리는 중`
    : `의견 ${decision.arrivedOpinionCount}개 도착`;
  return [
    `선택지 ${decision.choiceCount}개`,
    opinion,
    `막힌 태스크 ${decision.blockedTaskCount}개`,
  ].join(' · ');
};

// 결정해 주세요 목록. 마감이 급한 순으로 받아서 그대로 보여줌
const DecisionList = ({
  decisions,
  variant,
  emptyMessage,
}: DecisionListProps) => {
  const navigate = useNavigate();

  if (decisions.length === 0) {
    return (
      <p className="rounded-xl bg-subtle px-4 py-3.5 text-[13px] leading-normal text-fg-sub">
        {emptyMessage}
      </p>
    );
  }

  return (
    <ul className="flex flex-col overflow-hidden rounded-xl bg-subtle">
      {decisions.map((decision) => {
        // 오늘 마감 · 기한 초과는 02c에서 빨강으로 강조
        const isUrgent = variant === 'dashboard' && decision.dueInDays <= 0;

        return (
          <li
            key={decision.id}
            className={cn(
              'flex items-center gap-3 border-line px-4 py-3.5 [&:not(:first-child)]:border-t',
              isUrgent ? 'bg-conflict-soft' : 'bg-surface',
            )}
          >
            <div className="flex min-w-0 flex-1 flex-col gap-1 leading-normal">
              <p className="text-sm font-medium">{decision.title}</p>
              <p className="text-xs text-fg-sub">
                {getMeta(decision, variant)}
              </p>
              {isUrgent && decision.blockedTaskCount > 0 && (
                <p className="text-xs font-medium text-conflict">
                  결정이 늦어지면 태스크 {decision.blockedTaskCount}개가
                  시작하지 못해요
                </p>
              )}
            </div>
            {variant === 'dashboard' &&
              (isUrgent ? (
                <span className="shrink-0 rounded bg-conflict px-2 py-0.5 text-xs leading-normal font-medium text-white">
                  {decision.dueInDays === 0 ? '오늘 마감' : '기한 초과'}
                </span>
              ) : (
                <StatusDot color="gray" label={`D-${decision.dueInDays}`} />
              ))}
            <Button
              variant="text"
              size="lg"
              className="px-2"
              onClick={() => navigate(`/issues/${decision.id}`)}
            >
              결정하기
            </Button>
          </li>
        );
      })}
    </ul>
  );
};

export default DecisionList;
