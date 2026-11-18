import { useNavigate } from 'react-router';

import checkIcon from '@/assets/icons/check.svg';
import {
  DashboardCard,
  DashboardEmpty,
  KindChip,
} from '@/components/home/dashboard/DashboardCard';
import { useHomeRequests, useReadHomeRequest } from '@/features/home/hooks';
import { toNotificationTarget } from '@/features/notification/link';
import { formatRelativeTime } from '@/lib/date';
import { useTeamStore } from '@/store/teamStore';

import type { HomeRequestKind } from '@/features/home/types';

const KIND: Record<HomeRequestKind, { label: string; className: string }> = {
  OPINION_REQUEST: {
    label: '의견 요청',
    className: 'bg-primary-soft text-primary',
  },
  ISSUE_ASSIGNED: {
    label: '담당 지정',
    className: 'bg-warning-soft text-warning',
  },
  TASK_UPDATE: {
    label: '태스크 갱신안',
    className: 'bg-success-soft text-success',
  },
};

interface RequestCardProps {
  firstName: string;
  projectId: number;
}

// 02f 왼쪽 아래 · 내 요청 건 (NOTI-03, 안 읽은 것만 최신순)
const RequestCard = ({ firstName, projectId }: RequestCardProps) => {
  const navigate = useNavigate();
  const setCurrentTeamId = useTeamStore((state) => state.setCurrentTeamId);
  const setCurrentProjectId = useTeamStore(
    (state) => state.setCurrentProjectId,
  );
  const requestsQuery = useHomeRequests(projectId);
  const readRequest = useReadHomeRequest();
  const now = new Date().toISOString();

  const data = requestsQuery.data;
  const items = data?.items ?? [];

  // 누르면 알림 읽음(NOTI-02) 뒤, 다른 팀 · 프로젝트 건이면 그쪽으로 바꾼 뒤 그 화면으로
  const open = (notificationId: number) => {
    const item = items.find(
      (request) => request.notificationId === notificationId,
    );
    if (!item) return;
    readRequest.mutate(notificationId);
    const { teamId, projectId: linkProjectId } = item.link;
    if (teamId !== undefined) setCurrentTeamId(teamId);
    if (linkProjectId !== undefined) setCurrentProjectId(linkProjectId);
    const target = toNotificationTarget(item.link);
    navigate(target.path, { state: target.state });
  };

  return (
    <DashboardCard
      title={`${firstName} 님 요청 건`}
      aside={
        <div className="flex shrink-0 items-center gap-1.5 leading-normal">
          {data !== undefined && data.total > 0 && (
            <KindChip
              label={`안 읽음 ${data.total}`}
              className="bg-danger-soft text-danger"
            />
          )}
          <button
            type="button"
            onClick={() => navigate('/issues')}
            className="cursor-pointer text-[13px] font-medium text-primary"
          >
            전체 보기 ›
          </button>
        </div>
      }
    >
      {requestsQuery.isPending ? (
        <p className="px-1 py-4 text-[13px] leading-normal text-fg-sub">
          불러오는 중…
        </p>
      ) : items.length === 0 ? (
        <DashboardEmpty
          icon={checkIcon}
          title="확인할 요청이 없어요"
          description="의견 요청 · 담당 지정 · 태스크 갱신안이 오면 여기에 보여요"
        />
      ) : (
        <ul className="flex flex-col overflow-hidden rounded-lg bg-surface">
          {items.map((request) => (
            <li
              key={request.notificationId}
              className="border-frame-line [&:not(:first-child)]:border-t"
            >
              <button
                type="button"
                onClick={() => open(request.notificationId)}
                className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left leading-normal hover:bg-subtle"
              >
                <span
                  aria-label="안 읽음"
                  className="size-[7px] shrink-0 rounded-full bg-primary"
                />
                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                  <span className="flex items-center gap-2">
                    <KindChip {...KIND[request.kind]} />
                    <span className="truncate text-sm font-semibold">
                      {request.title}
                    </span>
                  </span>
                  {request.description && (
                    <span className="truncate text-xs text-fg-sub">
                      {request.description}
                    </span>
                  )}
                </span>
                <span className="shrink-0 text-xs text-fg-sub">
                  {formatRelativeTime(request.createdAt, now)}
                </span>
                <span aria-hidden="true" className="text-base text-fg-sub">
                  ›
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  );
};

export default RequestCard;
