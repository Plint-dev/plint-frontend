import { useState } from 'react';

import TeamInfoForm from '@/components/member/TeamInfoForm';
import TeamNotifyForm from '@/components/member/TeamNotifyForm';
import Tabs from '@/components/ui/Tabs';
import PageTop from '@/components/layout/PageTop';
import { useMember } from '@/features/auth/member';
import { canEditTeamInfo } from '@/lib/permission';

type SettingTab = 'INFO' | 'NOTIFY';

const TABS: { value: SettingTab; label: string }[] = [
  { value: 'INFO', label: '팀 정보' },
  { value: 'NOTIFY', label: '알림' },
];

// 15c 팀 설정 · 팀 정보(대표 관리자) · 알림(관리자)
// 팀을 바꾸면 고치던 내용이 다른 팀에 저장되지 않게 화면을 새로 그림
const TeamSettingPage = () => {
  const { team } = useMember();
  return (
    <TeamSettingContent
      key={team.teamId}
      teamId={team.teamId}
      canEditInfo={canEditTeamInfo(team)}
    />
  );
};

const TeamSettingContent = ({
  teamId,
  canEditInfo,
}: {
  teamId: number;
  canEditInfo: boolean;
}) => {
  const tabs = canEditInfo
    ? TABS
    : TABS.filter((item) => item.value !== 'INFO');
  const [tab, setTab] = useState<SettingTab>(tabs[0].value);

  return (
    <div className="flex flex-col gap-6">
      <PageTop gap={6}>
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          팀 설정
        </h1>

        <Tabs
          label="팀 설정"
          items={tabs}
          value={tab}
          onChange={(value) => setTab(value as SettingTab)}
        />
      </PageTop>

      {/* 탭을 옮겨도 고치던 내용이 남게 숨기기만 함 */}
      {canEditInfo && (
        <div role="tabpanel" aria-label="팀 정보" hidden={tab !== 'INFO'}>
          <TeamInfoForm teamId={teamId} />
        </div>
      )}

      <div role="tabpanel" aria-label="알림" hidden={tab !== 'NOTIFY'}>
        <TeamNotifyForm teamId={teamId} />
      </div>
    </div>
  );
};

export default TeamSettingPage;
