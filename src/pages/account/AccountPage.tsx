import LoadingText from '@/components/recruit/LoadingText';
import PageTop from '@/components/layout/PageTop';
import AccountTab from '@/components/mypage/AccountTab';
import ProfileHeader from '@/components/mypage/ProfileHeader';
import { useLogout, useMe } from '@/features/auth/hooks';

// 팀이 없는 사람의 계정 관리 (TC-23). 마이페이지는 팀 화면 안에 있어 팀이 없으면 들어갈 수 없음
// 로그인 방식 · 로그인 기기 · 로그아웃 · 계정 삭제는 마이페이지 계정 관리 탭과 같음
const AccountPage = () => {
  const { data: me } = useMe();
  const logout = useLogout();

  if (!me) return <LoadingText>계정 정보를 불러오는 중이에요…</LoadingText>;
  return (
    <div className="flex flex-col gap-9">
      <PageTop>
        <ProfileHeader
          name={me.name}
          email={me.email}
          imageUrl={me.profileImageUrl}
        />
      </PageTop>
      <AccountTab
        email={me.email}
        loginMethods={me.loginMethods}
        teams={me.teams.filter((team) => team.status === 'ACTIVE')}
        onLogout={() => logout.mutate()}
      />
    </div>
  );
};

export default AccountPage;
