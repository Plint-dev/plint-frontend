import AdminHome from '@/components/home/AdminHome';
import DashboardHome from '@/components/home/dashboard/DashboardHome';
import HomeHeading from '@/components/home/HomeHeading';
import MemberHome from '@/components/home/MemberHome';
import Button from '@/components/ui/Button';
import { getGreetingName, useMember } from '@/features/auth/member';
import { useCurrentProject } from '@/features/team/hooks';
import { canSeeAdminHome } from '@/lib/permission';
import { MOCK_DASHBOARD } from '@/mocks/dashboard';

// 02 홈. 프로젝트가 있으면 02f 4분할 대시보드
// 프로젝트가 없으면 시작하기: 관리자 02a · 그 외 빈 02d
const HomePage = () => {
  const { me, team } = useMember();
  const { isAdmin, isOwner } = team;
  const { projectsQuery, project } = useCurrentProject();
  const firstName = getGreetingName(me.name);

  if (projectsQuery.isError) {
    return (
      <div className="flex flex-col items-start gap-4">
        <HomeHeading
          title="홈을 불러오지 못했어요"
          description="잠시 후 다시 시도해 주세요."
        />
        <Button
          variant="secondary"
          isLoading={projectsQuery.isRefetching}
          onClick={() => void projectsQuery.refetch()}
        >
          다시 시도
        </Button>
      </div>
    );
  }

  if (projectsQuery.isPending) return null;

  if (project) {
    // TODO: 백엔드 #146~#151 연결 전까지 목 데이터
    return (
      <DashboardHome
        firstName={firstName}
        projectName={project.name}
        dashboard={MOCK_DASHBOARD}
      />
    );
  }

  return canSeeAdminHome({ isAdmin }) ? (
    <AdminHome
      firstName={firstName}
      isOwner={isOwner}
      teamName={team.teamName}
      project={null}
      home={null}
      isTeamNamed={team.teamName !== `${me.name}의 팀`}
    />
  ) : (
    <MemberHome firstName={firstName} home={null} opinionRequests={[]} />
  );
};

export default HomePage;
