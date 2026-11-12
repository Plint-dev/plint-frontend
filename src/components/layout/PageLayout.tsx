import { useState } from 'react';
import { Outlet } from 'react-router';

import Header from '@/components/layout/Header';
import Sidebar from '@/components/layout/Sidebar';
import { useLogout } from '@/features/auth/hooks';
import { useMember } from '@/features/auth/member';
import { useCurrentProject } from '@/features/team/hooks';
import {
  MOCK_NOTIFICATIONS,
  MOCK_NOTIFICATION_NOW,
} from '@/mocks/notification';
import { canUploadDocument } from '@/lib/permission';
import { useTeamStore } from '@/store/teamStore';
import { JOB_LABEL } from '@/types/code';

// 로그인 후 화면 공통 틀. 라우터에서 하위 화면을 Outlet으로 받음
const PageLayout = () => {
  const { me, activeTeams, team } = useMember();
  const setCurrentTeamId = useTeamStore((state) => state.setCurrentTeamId);
  const setCurrentProjectId = useTeamStore(
    (state) => state.setCurrentProjectId,
  );
  const { projects, project } = useCurrentProject();
  const logout = useLogout();
  // TODO: 알림 API 연결 (#55). 읽음 처리는 NOTI-02 (ids를 비우면 전부)
  const [notifications, setNotifications] = useState(() => [
    ...MOCK_NOTIFICATIONS,
  ]);
  const teams = activeTeams.map(({ teamId, teamName }) => ({
    id: teamId,
    name: teamName,
  }));
  const projectOptions = projects.map(({ projectId, name }) => ({
    id: projectId,
    name,
  }));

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
          projects={projectOptions}
          currentProjectId={project?.projectId}
          canAddProject={canUploadDocument(team)}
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
          onTeamSelect={setCurrentTeamId}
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
