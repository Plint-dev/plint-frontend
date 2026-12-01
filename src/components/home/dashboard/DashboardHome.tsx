import { Fragment } from 'react';

import EmptyProjectNotice from '@/components/home/EmptyProjectNotice';
import HomeHeading from '@/components/home/HomeHeading';
import {
  ProjectIssueCard,
  WeeklyIssueCard,
} from '@/components/home/dashboard/IssueCharts';
import {
  DecideCard,
  MyTaskCard,
  RecruitingCard,
} from '@/components/home/dashboard/HomeWidgetCards';
import NoticeCard from '@/components/home/dashboard/NoticeCard';
import RequestCard from '@/components/home/dashboard/RequestCard';
import Button from '@/components/ui/Button';
import { useHomeSettings } from '@/features/account/hooks';
import { useHomeStats } from '@/features/home/hooks';
import { useHome } from '@/features/team/hooks';
import { formatMonthDay, formatWeekdayKo } from '@/lib/date';

import type { HomeWidget } from '@/features/account/types';
import type { ProjectSummary } from '@/features/team/types';
import type { ReactNode } from 'react';

// 마이페이지에서 저장한 적 없을 때 (서버 기본값과 같음)
const DEFAULT_WIDGETS: HomeWidget[] = [
  'WEEK_ISSUES',
  'PROJECT_ISSUES',
  'MY_REQUESTS',
];

interface DashboardHomeProps {
  firstName: string;
  project: ProjectSummary;
  // 기획서가 없을 때 올리기 버튼 (관리자 + 기획)
  canUpload: boolean;
}

// 02f 홈 · 4분할. 앞 3칸은 마이페이지 홈 설정(AUTH-15)대로, 마지막 칸은 관리자 공지 고정 (TC-27)
const DashboardHome = ({
  firstName,
  project,
  canUpload,
}: DashboardHomeProps) => {
  const { projectId, name: projectName } = project;
  const statsQuery = useHomeStats(projectId);
  const settingsQuery = useHomeSettings();
  const widgets = settingsQuery.data?.widgets ?? DEFAULT_WIDGETS;
  // 결정할 이슈 · 모집 현황 칸을 골랐을 때만 홈 API를 씀
  const needsHome = widgets.some(
    (widget) => widget === 'ISSUES_TO_DECIDE' || widget === 'RECRUITING',
  );
  const homeQuery = useHome(needsHome ? projectId : undefined);

  if (statsQuery.isError) {
    return (
      <div className="flex flex-col items-start gap-4">
        <HomeHeading
          title="홈을 불러오지 못했어요"
          description="잠시 후 다시 시도해 주세요."
        />
        <Button
          variant="secondary"
          isLoading={statsQuery.isRefetching}
          onClick={() => void statsQuery.refetch()}
        >
          다시 시도
        </Button>
      </div>
    );
  }

  const stats = statsQuery.data;
  const weeklyPoints =
    stats?.team.days.map((point) => ({
      date: formatMonthDay(point.date),
      day: formatWeekdayKo(point.date),
      count: point.created,
    })) ?? [];
  const projectPoints =
    stats?.project.days.map((point) => ({
      date: formatMonthDay(point.date),
      day: formatWeekdayKo(point.date),
      created: point.created,
      resolved: point.resolved,
    })) ?? [];

  const renderWidget = (widget: HomeWidget): ReactNode => {
    switch (widget) {
      case 'WEEK_ISSUES':
        return (
          stats && (
            <WeeklyIssueCard
              points={weeklyPoints}
              lastWeekTotal={stats.team.previousTotal}
              busyThreshold={stats.team.busyThreshold}
            />
          )
        );
      case 'PROJECT_ISSUES':
        return (
          stats && (
            <ProjectIssueCard
              projectName={projectName}
              points={projectPoints}
              openCount={stats.project.open}
            />
          )
        );
      case 'MY_REQUESTS':
        return <RequestCard firstName={firstName} projectId={projectId} />;
      case 'ISSUES_TO_DECIDE':
        return <DecideCard home={homeQuery.data} />;
      case 'MY_TASKS':
        return <MyTaskCard />;
      case 'RECRUITING':
        return <RecruitingCard home={homeQuery.data} />;
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <HomeHeading
        title={`${firstName} 님, 이번 주 흐름을 한눈에 볼 수 있어요`}
      />
      {!project.latestVersion && (
        <EmptyProjectNotice project={project} canUpload={canUpload} />
      )}
      <div className="grid gap-5 lg:grid-cols-2">
        {widgets.map((widget) => (
          <Fragment key={widget}>{renderWidget(widget)}</Fragment>
        ))}
        <NoticeCard />
      </div>
    </div>
  );
};

export default DashboardHome;
