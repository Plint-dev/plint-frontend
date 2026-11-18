import { Link } from 'react-router';

import checkIcon from '@/assets/icons/check.svg';
import {
  DashboardCard,
  DashboardEmpty,
  KindChip,
} from '@/components/home/dashboard/DashboardCard';
import { cn } from '@/lib/cn';

import type { HomeRequest, RequestKind } from '@/mocks/dashboard';

const KIND: Record<RequestKind, { label: string; className: string }> = {
  OPINION: { label: '의견 요청', className: 'bg-primary-soft text-primary' },
  ASSIGNED: { label: '담당 지정', className: 'bg-warning-soft text-warning' },
  TASK_UPDATE: {
    label: '태스크 갱신안',
    className: 'bg-success-soft text-success',
  },
};

interface RequestCardProps {
  firstName: string;
  requests: HomeRequest[];
}

// 02f 왼쪽 아래 · 내 요청 건 (안 읽은 것 먼저)
const RequestCard = ({ firstName, requests }: RequestCardProps) => {
  const unread = requests.filter((request) => !request.isRead).length;

  return (
    <DashboardCard
      title={`${firstName} 님 요청 건`}
      aside={
        <div className="flex shrink-0 items-center gap-1.5 leading-normal">
          {unread > 0 && (
            <KindChip
              label={`안 읽음 ${unread}`}
              className="bg-danger-soft text-danger"
            />
          )}
          <Link to="/issues" className="text-[13px] font-medium text-primary">
            전체 보기 ›
          </Link>
        </div>
      }
    >
      {requests.length === 0 ? (
        <DashboardEmpty
          icon={checkIcon}
          title="확인할 요청이 없어요"
          description="의견 요청 · 담당 지정 · 태스크 갱신안이 오면 여기에 보여요"
        />
      ) : (
        <ul className="flex flex-col overflow-hidden rounded-lg bg-surface">
          {requests.map((request) => (
            <li
              key={request.id}
              className="border-frame-line [&:not(:first-child)]:border-t"
            >
              <Link
                to={request.path}
                className="flex items-center gap-3 px-4 py-3 leading-normal hover:bg-subtle"
              >
                <span
                  aria-label={request.isRead ? undefined : '안 읽음'}
                  className={cn(
                    'size-[7px] shrink-0 rounded-full',
                    !request.isRead && 'bg-primary',
                  )}
                />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex items-center gap-2">
                    <KindChip {...KIND[request.kind]} />
                    <span className="truncate text-sm font-semibold">
                      {request.title}
                    </span>
                  </span>
                  <span className="truncate text-xs text-fg-sub">
                    {request.description}
                  </span>
                </span>
                <span className="shrink-0 text-xs text-fg-sub">
                  {request.time}
                </span>
                <span aria-hidden="true" className="text-base text-fg-sub">
                  ›
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  );
};

export default RequestCard;
