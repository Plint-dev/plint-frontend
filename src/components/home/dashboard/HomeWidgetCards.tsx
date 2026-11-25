import { Link } from 'react-router';

import checkIcon from '@/assets/icons/check.svg';
import {
  DashboardCard,
  DashboardEmpty,
} from '@/components/home/dashboard/DashboardCard';
import { daysUntil } from '@/lib/date';

import type { HomeResponse } from '@/features/team/types';

const ALL_LINK_CLASS =
  'text-[13px] leading-normal text-fg-sub hover:text-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

const deadlineText = (deadline: string | null) => {
  if (!deadline) return null;
  const days = daysUntil(deadline);
  if (days < 0) return '기한 지남';
  if (days === 0) return '오늘 마감';
  return `D-${days}`;
};

// 마이페이지 홈 설정 · 결정할 이슈 (결정 기한이 가까운 순 3개, 관리자만 서버가 줌)
export const DecideCard = ({ home }: { home: HomeResponse | undefined }) => {
  const decisions = home?.issuesToDecide ?? [];
  return (
    <DashboardCard
      title="결정할 이슈"
      aside={
        <Link to="/issues" className={ALL_LINK_CLASS}>
          전체 보기
        </Link>
      }
    >
      {decisions.length === 0 ? (
        <DashboardEmpty
          icon={checkIcon}
          title="결정할 이슈가 없어요"
          description="결정이 필요한 이슈가 생기면 여기에 보여요."
        />
      ) : (
        <ul className="flex flex-col gap-2">
          {decisions.map((decision) => {
            const deadline = deadlineText(decision.deadline);
            return (
              <li key={decision.issueId}>
                <Link
                  to={`/issues/${decision.issueId}`}
                  className="flex items-center gap-3 rounded-lg bg-surface px-4 py-3 text-[13px] leading-normal hover:bg-fill focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span className="shrink-0 text-fg-sub">{decision.label}</span>
                  <span className="min-w-0 flex-1 truncate font-medium">
                    {decision.title}
                  </span>
                  {deadline && (
                    <span className="shrink-0 text-fg-sub">{deadline}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </DashboardCard>
  );
};

// 마이페이지 홈 설정 · 내 태스크 (태스크 홈 API 전이라 서버도 빈 목록 → 태스크 화면으로 안내)
export const MyTaskCard = () => (
  <DashboardCard
    title="내 태스크"
    aside={
      <Link to="/tasks" className={ALL_LINK_CLASS}>
        전체 보기
      </Link>
    }
  >
    <DashboardEmpty
      icon={checkIcon}
      title="진행 중인 태스크가 없어요"
      description="맡은 태스크가 생기면 여기에 보여요."
    />
  </DashboardCard>
);

// 마이페이지 홈 설정 · 모집 현황 (모집 중인 공고가 없으면 서버가 null)
export const RecruitingCard = ({
  home,
}: {
  home: HomeResponse | undefined;
}) => {
  const recruiting = home?.recruiting;
  const items = recruiting
    ? [
        { label: '모집 중인 공고', value: recruiting.openPosts },
        { label: '새 지원자', value: recruiting.newApplicants },
        { label: '오늘 면접', value: recruiting.interviewsToday },
      ]
    : [];
  return (
    <DashboardCard
      title="모집 현황"
      aside={
        <Link to="/recruit" className={ALL_LINK_CLASS}>
          전체 보기
        </Link>
      }
    >
      {items.length === 0 ? (
        <DashboardEmpty
          icon={checkIcon}
          title="모집 중인 공고가 없어요"
          description="공고를 올리면 지원 현황을 여기서 볼 수 있어요."
        />
      ) : (
        <dl className="grid grid-cols-3 gap-2">
          {items.map((item) => (
            <div
              key={item.label}
              className="flex flex-col gap-1 rounded-lg bg-surface px-4 py-4 leading-normal"
            >
              <dt className="text-[13px] text-fg-sub">{item.label}</dt>
              <dd className="text-[24px] font-bold">{item.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </DashboardCard>
  );
};
