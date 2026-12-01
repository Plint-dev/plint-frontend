import AdminHome from '@/components/home/AdminHome';
import DashboardHome from '@/components/home/dashboard/DashboardHome';
import HiddenProjectsHome from '@/components/home/HiddenProjectsHome';
import HomeHeading from '@/components/home/HomeHeading';
import MemberHome from '@/components/home/MemberHome';
import Button from '@/components/ui/Button';
import { useMember } from '@/features/auth/member';
import {
  useCurrentProject,
  useProjectsWithHidden,
} from '@/features/team/hooks';
import { canSeeAdminHome, canUploadDocument } from '@/lib/permission';

// 02 홈. 프로젝트가 있으면 02f 4분할 대시보드
// 프로젝트가 없으면 시작하기: 관리자 02a · 그 외 빈 02d
// 숨긴 프로젝트만 있으면 이미 쓰던 팀이라 시작하기 대신 숨김 안내 (모두 삭제했으면 처음처럼 시작하기)
const HomePage = () => {
  const { me, team } = useMember();
  const { isAdmin, isOwner } = team;
  const { projectsQuery, project } = useCurrentProject();
  const withHiddenQuery = useProjectsWithHidden(team.teamId);
  const firstName = me.name;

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
        project={project}
        canUpload={canUploadDocument(team)}
      />
    );
  }

  // 숨긴 프로젝트 수를 받기 전엔 시작하기가 잠깐 보이지 않게 기다림
  if (withHiddenQuery.isPending) return null;
  const hiddenCount = (withHiddenQuery.data ?? []).filter(
    (item) => item.hidden,
  ).length;
  if (hiddenCount > 0) {
    return <HiddenProjectsHome firstName={firstName} isAdmin={isAdmin} />;
  }

  return canSeeAdminHome({ isAdmin }) ? (
    <AdminHome
      firstName={firstName}
      isOwner={isOwner}
      teamName={team.teamName}
      project={null}
      home={null}
      isTeamNamed={team.isTeamNamed}
      hasInvited={team.hasInvited}
    />
  ) : (
    <MemberHome firstName={firstName} home={null} opinionRequests={[]} />
  );
};

export default HomePage;
