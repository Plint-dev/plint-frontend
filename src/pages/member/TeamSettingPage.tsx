import { useSearchParams } from 'react-router';

import MemberSection from '@/components/member/MemberSection';
import TeamDisbandSection from '@/components/member/TeamDisbandSection';
import TeamInfoForm from '@/components/member/TeamInfoForm';
import TeamRuleSection from '@/components/team-rule/TeamRuleSection';
import Tabs from '@/components/ui/Tabs';
import PageTop from '@/components/layout/PageTop';
import { TEAM_SETTING_TAB_PARAM } from '@/components/layout/menu';
import { useMember } from '@/features/auth/member';
import { getTeamSettingTabs } from '@/lib/permission';

import type { TeamSettingTab } from '@/lib/permission';

const TAB_LABEL: Record<TeamSettingTab, string> = {
  RULE: '팀 규칙',
  MEMBER: '멤버 · 역할',
  INFO: '팀 정보',
};

// 14 팀 규칙 · 15a 멤버 · 역할 · 15c 팀 정보 + 팀 해체 (대표 관리자)
// 알림은 마이페이지 · 알림, 프로젝트는 프로젝트 관리로
// 팀을 바꾸면 고치던 내용이 다른 팀에 저장되지 않게 화면을 새로 그림
const TeamSettingPage = () => {
  const { team } = useMember();
  return <TeamSettingContent key={team.teamId} />;
};

const TeamSettingContent = () => {
  const { team } = useMember();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabs = getTeamSettingTabs(team);
  const requested = tabs.find(
    (item) => TEAM_SETTING_TAB_PARAM[item] === searchParams.get('tab'),
  );
  const tab = requested ?? tabs[0];

  const changeTab = (value: TeamSettingTab) =>
    setSearchParams({ tab: TEAM_SETTING_TAB_PARAM[value] }, { replace: true });

  return (
    <div className="flex flex-col gap-6">
      {/* 마이페이지처럼 탭이 윗부분 아래 선 위에 붙음 (탭 줄 자체 선은 없음) */}
      <PageTop endsWithTabs gap={6}>
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          팀 설정
        </h1>

        <Tabs
          hasLine={false}
          label="팀 설정"
          items={tabs.map((value) => ({ value, label: TAB_LABEL[value] }))}
          value={tab}
          onChange={(value) => changeTab(value as TeamSettingTab)}
        />
      </PageTop>

      {/* 팀 규칙은 저장 전 바꾼 내용이 남게 숨기기만 함. 멤버는 고르는 동안만 불러옴 */}
      {tabs.includes('RULE') && (
        <div
          role="tabpanel"
          aria-label={TAB_LABEL.RULE}
          hidden={tab !== 'RULE'}
        >
          <TeamRuleSection />
        </div>
      )}

      {tab === 'MEMBER' && (
        <div role="tabpanel" aria-label={TAB_LABEL.MEMBER}>
          <MemberSection />
        </div>
      )}

      {/* 탭을 옮겨도 고치던 내용이 남게 숨기기만 함 */}
      {tabs.includes('INFO') && (
        <div
          role="tabpanel"
          aria-label={TAB_LABEL.INFO}
          hidden={tab !== 'INFO'}
          className="flex flex-col gap-8"
        >
          <TeamInfoForm teamId={team.teamId} />
          <TeamDisbandSection teamId={team.teamId} teamName={team.teamName} />
        </div>
      )}
    </div>
  );
};

export default TeamSettingPage;
