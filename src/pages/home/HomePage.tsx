import AdminHome from '@/components/home/AdminHome';
import DashboardHome from '@/components/home/dashboard/DashboardHome';
import HiddenProjectNotice from '@/components/home/HiddenProjectNotice';
import HomeHeading from '@/components/home/HomeHeading';
import MemberHome from '@/components/home/MemberHome';
import Button from '@/components/ui/Button';
import { getGreetingName, useMember } from '@/features/auth/member';
import { useCurrentProject } from '@/features/team/hooks';
import { canSeeAdminHome } from '@/lib/permission';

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
    return (
      <DashboardHome
        firstName={firstName}
        projectName={project.name}
        projectId={project.projectId}
      />
    );
  }

  // 보이는 프로젝트가 없으면 제목 아래에 숨긴 프로젝트 안내 (팀 설정은 관리자만)
  const notice = (
    <HiddenProjectNotice teamId={team.teamId} canOpenProjects={isAdmin} />
  );
  return canSeeAdminHome({ isAdmin }) ? (
    <AdminHome
      firstName={firstName}
      isOwner={isOwner}
      teamName={team.teamName}
      project={null}
      home={null}
      isTeamNamed={team.teamName !== `${me.name}의 팀`}
      notice={notice}
    />
  ) : (
    <MemberHome
      firstName={firstName}
      home={null}
      opinionRequests={[]}
      notice={notice}
    />
  );
};

export default HomePage;
