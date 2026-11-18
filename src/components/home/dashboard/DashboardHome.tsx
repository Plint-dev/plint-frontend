import HomeHeading from '@/components/home/HomeHeading';
import {
  ProjectIssueCard,
  WeeklyIssueCard,
} from '@/components/home/dashboard/IssueCharts';
import NoticeCard from '@/components/home/dashboard/NoticeCard';
import RequestCard from '@/components/home/dashboard/RequestCard';
import Button from '@/components/ui/Button';
import { useHomeStats } from '@/features/home/hooks';
import { formatMonthDay, formatWeekdayKo } from '@/lib/date';

interface DashboardHomeProps {
  firstName: string;
  projectName: string;
  projectId: number;
}

// 02f 홈 · 4분할 (이번 주 이슈 · 프로젝트 이슈 / 내 요청 건 · 관리자 공지)
const DashboardHome = ({
  firstName,
  projectName,
  projectId,
}: DashboardHomeProps) => {
  const statsQuery = useHomeStats(projectId);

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

  return (
    <div className="flex flex-col gap-5">
      <HomeHeading
        title={`${firstName} 님, 이번 주 흐름을 한눈에 볼 수 있어요`}
      />
      <div className="grid gap-5 lg:grid-cols-2">
        {stats && (
          <>
            <WeeklyIssueCard
              points={weeklyPoints}
              lastWeekTotal={stats.team.previousTotal}
              busyThreshold={stats.team.busyThreshold}
            />
            <ProjectIssueCard
              projectName={projectName}
              points={projectPoints}
              openCount={stats.project.open}
            />
          </>
        )}
        <RequestCard firstName={firstName} projectId={projectId} />
        <NoticeCard />
      </div>
    </div>
  );
};

export default DashboardHome;
