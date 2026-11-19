import { useState } from 'react';
import { useSearchParams } from 'react-router';

import TeamDisbandSection from '@/components/member/TeamDisbandSection';
import TeamInfoForm from '@/components/member/TeamInfoForm';
import TeamNotifyForm from '@/components/member/TeamNotifyForm';
import TeamProjectPanel from '@/components/member/TeamProjectPanel';
import Tabs from '@/components/ui/Tabs';
import PageTop from '@/components/layout/PageTop';
import { useMember } from '@/features/auth/member';
import { canEditTeamInfo, canUploadDocument } from '@/lib/permission';

type SettingTab = 'INFO' | 'PROJECTS' | 'NOTIFY';

const TABS: { value: SettingTab; label: string }[] = [
  { value: 'INFO', label: '팀 정보' },
  { value: 'PROJECTS', label: '프로젝트' },
  { value: 'NOTIFY', label: '알림' },
];

// 15c 팀 설정 · 팀 정보 + 팀 해체(대표 관리자) · 프로젝트 · 알림(관리자)
// 팀을 바꾸면 고치던 내용이 다른 팀에 저장되지 않게 화면을 새로 그림
const TeamSettingPage = () => {
  const { team } = useMember();
  return (
    <TeamSettingContent
      key={team.teamId}
      teamId={team.teamId}
      teamName={team.teamName}
      canEditInfo={canEditTeamInfo(team)}
      canManageProjects={canUploadDocument(team)}
    />
  );
};

const TeamSettingContent = ({
  teamId,
  teamName,
  canEditInfo,
  canManageProjects,
}: {
  teamId: number;
  teamName: string;
  canEditInfo: boolean;
  canManageProjects: boolean;
}) => {
  const tabs = canEditInfo
    ? TABS
    : TABS.filter((item) => item.value !== 'INFO');
  // 홈의 숨긴 프로젝트 안내에서 오면 프로젝트 탭으로 (?tab=projects)
  const [searchParams] = useSearchParams();
  const [tab, setTab] = useState<SettingTab>(
    searchParams.get('tab') === 'projects' ? 'PROJECTS' : tabs[0].value,
  );

  return (
    <div className="flex flex-col gap-6">
      <PageTop endsWithTabs gap={6}>
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          팀 설정
        </h1>

        <Tabs
          hasLine={false}
          label="팀 설정"
          items={tabs}
          value={tab}
          onChange={(value) => setTab(value as SettingTab)}
        />
      </PageTop>

      {/* 탭을 옮겨도 고치던 내용이 남게 숨기기만 함 */}
      {canEditInfo && (
        <div
          role="tabpanel"
          aria-label="팀 정보"
          hidden={tab !== 'INFO'}
          className="flex flex-col gap-8"
        >
          <TeamInfoForm teamId={teamId} />
          <TeamDisbandSection teamId={teamId} teamName={teamName} />
        </div>
      )}

      <div role="tabpanel" aria-label="프로젝트" hidden={tab !== 'PROJECTS'}>
        <TeamProjectPanel teamId={teamId} canManage={canManageProjects} />
      </div>

      <div role="tabpanel" aria-label="알림" hidden={tab !== 'NOTIFY'}>
        <TeamNotifyForm teamId={teamId} />
      </div>
    </div>
  );
};

export default TeamSettingPage;
