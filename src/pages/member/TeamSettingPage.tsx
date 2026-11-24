import TeamDisbandSection from '@/components/member/TeamDisbandSection';
import TeamInfoForm from '@/components/member/TeamInfoForm';
import PageTop from '@/components/layout/PageTop';
import { useMember } from '@/features/auth/member';

// 15c 팀 설정 · 팀 정보 + 팀 해체 (대표 관리자). 알림은 마이페이지 · 알림, 프로젝트는 프로젝트 관리로
// 팀을 바꾸면 고치던 내용이 다른 팀에 저장되지 않게 화면을 새로 그림
const TeamSettingPage = () => {
  const { team } = useMember();
  return (
    <div key={team.teamId} className="flex flex-col gap-6">
      <PageTop>
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          팀 설정
        </h1>
      </PageTop>
      <div className="flex flex-col gap-8">
        <TeamInfoForm teamId={team.teamId} />
        <TeamDisbandSection teamId={team.teamId} teamName={team.teamName} />
      </div>
    </div>
  );
};

export default TeamSettingPage;
