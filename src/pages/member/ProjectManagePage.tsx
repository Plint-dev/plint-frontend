import PageTop from '@/components/layout/PageTop';
import TeamProjectPanel from '@/components/member/TeamProjectPanel';
import { useMember } from '@/features/auth/member';
import { canUploadDocument } from '@/lib/permission';

// 15 프로젝트 관리 (관리자). 추가 · 숨김 · 삭제는 관리자 + 기획
// 팀을 바꾸면 확인 창 상태가 다른 팀에 남지 않게 화면을 새로 그림
const ProjectManagePage = () => {
  const { team } = useMember();
  return (
    <div className="flex flex-col gap-6">
      <PageTop>
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          프로젝트 관리
        </h1>
      </PageTop>
      <TeamProjectPanel
        key={team.teamId}
        teamId={team.teamId}
        canManage={canUploadDocument(team)}
      />
    </div>
  );
};

export default ProjectManagePage;
