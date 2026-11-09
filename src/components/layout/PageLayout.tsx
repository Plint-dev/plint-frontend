import { useState } from 'react';
import { Outlet } from 'react-router';

import Header from '@/components/layout/Header';
import Sidebar from '@/components/layout/Sidebar';
import { useLogout } from '@/features/auth/hooks';
import { useMember } from '@/features/auth/member';
import { MOCK_LAYOUT } from '@/mocks/layout';
import {
  MOCK_NOTIFICATIONS,
  MOCK_NOTIFICATION_NOW,
} from '@/mocks/notification';
import { useTeamStore } from '@/store/teamStore';
import { JOB_LABEL } from '@/types/code';

// 로그인 후 화면 공통 틀. 라우터에서 하위 화면을 Outlet으로 받음
const PageLayout = () => {
  const { me, activeTeams, team } = useMember();
  const setCurrentTeamId = useTeamStore((state) => state.setCurrentTeamId);
  const { projects } = MOCK_LAYOUT;
  const logout = useLogout();
  // TODO: 알림 API 연결 (#55). 읽음 처리는 NOTI-02 (ids를 비우면 전부)
  const [notifications, setNotifications] = useState(() => [
    ...MOCK_NOTIFICATIONS,
  ]);
  const teams = activeTeams.map(({ teamId, teamName }) => ({
    id: teamId,
    name: teamName,
  }));
  const teamProjects = projects.filter(
    (project) => project.teamId === team.teamId,
  );
  const [currentProjectId, setCurrentProjectId] = useState<number | undefined>(
    teamProjects[0]?.id,
  );

  // 팀을 바꾸면 그 팀의 첫 프로젝트로 (프로젝트가 없으면 비움)
  const handleTeamSelect = (teamId: number) => {
    setCurrentTeamId(teamId);
    setCurrentProjectId(
      projects.find((project) => project.teamId === teamId)?.id,
    );
  };

  return (
    <div className="flex min-h-screen">
      <Sidebar
        userName={me.name}
        jobs={team.jobs}
        menus={team.menus}
        isOwner={team.isOwner}
        badges={{
          issue: { label: '3', tone: 'conflict' },
          task: { label: '갱신', tone: 'warning' },
        }}
      />
      <div className="flex min-w-0 flex-1 flex-col bg-surface">
        <Header
          teams={teams}
          currentTeamId={team.teamId}
          projects={teamProjects}
          currentProjectId={currentProjectId}
          notifications={notifications}
          notificationNow={MOCK_NOTIFICATION_NOW}
          onNotificationRead={(id) =>
            setNotifications((prev) =>
              prev.map((item) =>
                item.id === id ? { ...item, read: true } : item,
              ),
            )
          }
          onNotificationReadAll={() =>
            setNotifications((prev) =>
              prev.map((item) => ({ ...item, read: true })),
            )
          }
          userName={me.name}
          userJobLabel={team.jobs.map((job) => JOB_LABEL[job]).join(' · ')}
          onTeamSelect={handleTeamSelect}
          onProjectSelect={setCurrentProjectId}
          onLogout={() => logout.mutate()}
        />
        <main className="flex-1 px-8 py-10">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default PageLayout;
