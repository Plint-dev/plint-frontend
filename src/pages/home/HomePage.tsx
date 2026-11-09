import AdminHome from '@/components/home/AdminHome';
import HomeHeading from '@/components/home/HomeHeading';
import MemberHome from '@/components/home/MemberHome';
import Button from '@/components/ui/Button';
import { getGreetingName, useMember } from '@/features/auth/member';
import { useMyOpinionRequests } from '@/features/issue/hooks';
import { useCurrentProject, useHome } from '@/features/team/hooks';
import { canSeeAdminHome } from '@/lib/permission';

// 02 홈. 관리자면 02a~02c, 아니면 02d
// 프로젝트가 없으면 홈 API 없이 02a(관리자) · 빈 02d(그 외)
const HomePage = () => {
  const { me, team } = useMember();
  const { isAdmin, isOwner } = team;
  const isAdminHome = canSeeAdminHome({ isAdmin });
  const { projectsQuery, project } = useCurrentProject();
  const projectId = project?.projectId;
  const homeQuery = useHome(projectId);
  const opinionQuery = useMyOpinionRequests(
    isAdminHome ? undefined : projectId,
  );
  const firstName = getGreetingName(me.name);

  const queries = [projectsQuery, homeQuery, opinionQuery];
  const failed = queries.find((query) => query.isError);
  if (failed) {
    return (
      <div className="flex flex-col items-start gap-4">
        <HomeHeading
          title="홈을 불러오지 못했어요"
          description="잠시 후 다시 시도해 주세요."
        />
        <Button
          variant="secondary"
          isLoading={queries.some((query) => query.isRefetching)}
          onClick={() =>
            queries
              .filter((query) => query.isError)
              .forEach((query) => void query.refetch())
          }
        >
          다시 시도
        </Button>
      </div>
    );
  }

  const isLoading =
    projectsQuery.isPending ||
    (projectId !== undefined &&
      (homeQuery.isPending || (!isAdminHome && opinionQuery.isPending)));
  if (isLoading) return null;

  const home = homeQuery.data ?? null;

  return isAdminHome ? (
    <AdminHome
      firstName={firstName}
      isOwner={isOwner}
      teamName={team.teamName}
      project={project}
      home={home}
      isTeamNamed={team.teamName !== `${me.name}의 팀`}
    />
  ) : (
    <MemberHome
      firstName={firstName}
      home={home}
      opinionRequests={opinionQuery.data ?? []}
    />
  );
};

export default HomePage;
