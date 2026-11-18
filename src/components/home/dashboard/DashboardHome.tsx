import HomeHeading from '@/components/home/HomeHeading';
import {
  ProjectIssueCard,
  WeeklyIssueCard,
} from '@/components/home/dashboard/IssueCharts';
import NoticeCard from '@/components/home/dashboard/NoticeCard';
import RequestCard from '@/components/home/dashboard/RequestCard';

import type { HomeDashboard } from '@/mocks/dashboard';

interface DashboardHomeProps {
  firstName: string;
  projectName: string;
  dashboard: HomeDashboard;
}

// 02f 홈 · 4분할 (이번 주 이슈 · 프로젝트 이슈 / 내 요청 건 · 관리자 공지)
// 직무별 칸 교체(02i · 02j)와 20b 홈 화면 설정 반영은 다음 작업
const DashboardHome = ({
  firstName,
  projectName,
  dashboard,
}: DashboardHomeProps) => {
  return (
    <div className="flex flex-col gap-5">
      <HomeHeading
        title={`${firstName} 님, 이번 주 흐름을 한눈에 볼 수 있어요`}
      />
      <div className="grid gap-5 lg:grid-cols-2">
        <WeeklyIssueCard
          points={dashboard.weeklyIssues}
          lastWeekTotal={dashboard.lastWeekIssueTotal}
        />
        <ProjectIssueCard
          projectName={projectName}
          points={dashboard.projectIssues}
          openCount={dashboard.openIssueCount}
        />
        <RequestCard firstName={firstName} requests={dashboard.requests} />
        <NoticeCard notices={dashboard.notices} />
      </div>
    </div>
  );
};

export default DashboardHome;
