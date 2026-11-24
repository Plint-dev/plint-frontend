import { useSearchParams } from 'react-router';

import AccountTab from '@/components/mypage/AccountTab';
import FeedbackTab from '@/components/mypage/FeedbackTab';
import HomeSettingTab from '@/components/mypage/HomeSettingTab';
import MyInfoTab from '@/components/mypage/MyInfoTab';
import NotifyTab from '@/components/mypage/NotifyTab';
import ProfileHeader from '@/components/mypage/ProfileHeader';
import Tabs from '@/components/ui/Tabs';
import PageTop from '@/components/layout/PageTop';
import { useLogout } from '@/features/auth/hooks';
import { getGreetingName, useMember } from '@/features/auth/member';

const TABS = [
  { value: 'info', label: '내 정보' },
  { value: 'home', label: '홈 설정' },
  { value: 'notify', label: '알림' },
  { value: 'feedback', label: '피드백' },
  { value: 'account', label: '계정 관리' },
] as const;

type MyTab = (typeof TABS)[number]['value'];

const isMyTab = (value: string | null): value is MyTab =>
  TABS.some((tab) => tab.value === value);

// 20a ~ 20d 마이페이지. 탭은 주소(?tab=)에 남겨 새로고침해도 유지
const MyPage = () => {
  const { me, team } = useMember();
  const logout = useLogout();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const tab: MyTab = isMyTab(tabParam) ? tabParam : 'info';
  const activeTeams = me.teams.filter((item) => item.status === 'ACTIVE');

  return (
    <div className="flex flex-col gap-9">
      <PageTop endsWithTabs gap={6}>
        <ProfileHeader
          name={me.name}
          email={me.email}
          imageUrl={me.profileImageUrl}
        />
        <Tabs
          hasLine={false}
          label="마이페이지"
          items={[...TABS]}
          value={tab}
          onChange={(value) =>
            setSearchParams(value === 'info' ? {} : { tab: value }, {
              replace: true,
            })
          }
        />
      </PageTop>

      <div
        role="tabpanel"
        aria-label={TABS.find((item) => item.value === tab)?.label}
      >
        {tab === 'info' && (
          <MyInfoTab
            name={me.name}
            email={me.email}
            teams={activeTeams}
            currentTeamId={team.teamId}
          />
        )}
        {tab === 'home' && (
          <HomeSettingTab firstName={getGreetingName(me.name)} />
        )}
        {tab === 'notify' && <NotifyTab />}
        {tab === 'feedback' && <FeedbackTab />}
        {tab === 'account' && (
          <AccountTab
            email={me.email}
            loginMethods={me.loginMethods}
            teams={activeTeams}
            onLogout={() => logout.mutate()}
          />
        )}
      </div>
    </div>
  );
};

export default MyPage;
