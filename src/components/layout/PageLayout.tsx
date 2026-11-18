import { useState } from 'react';
import { Outlet, useNavigate } from 'react-router';

import Header from '@/components/layout/Header';
import NotificationBanners from '@/components/layout/NotificationBanners';
import Sidebar from '@/components/layout/Sidebar';
import { useLogout } from '@/features/auth/hooks';
import { useMember } from '@/features/auth/member';
import {
  useNotifications,
  useReadNotifications,
} from '@/features/notification/hooks';
import { toNotificationTarget } from '@/features/notification/link';
import { useCurrentProject } from '@/features/team/hooks';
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
  const navigate = useNavigate();
  const notificationsQuery = useNotifications();
  const readNotifications = useReadNotifications();
  const notificationItems = notificationsQuery.data?.items ?? [];
  // 헤더 알림 목록 열림. 새 알림 배너의 '알림 N'으로도 열고, 열리면 배너를 닫음
  const [isNotificationMenuOpen, setIsNotificationMenuOpen] = useState(false);

  // 알림을 누르면 읽음 처리하고, 다른 팀 · 프로젝트 알림이면 그쪽으로 바꾼 뒤 그 화면으로
  const openNotification = (id: number) => {
    const item = notificationItems.find(
      (notification) => notification.notificationId === id,
    );
    if (!item) return;
    if (!item.read) readNotifications.mutate([id]);
    const { teamId, projectId } = item.link;
    if (teamId !== undefined && teamId !== team.teamId) {
      setCurrentTeamId(teamId);
    }
    if (projectId !== undefined) setCurrentProjectId(projectId);
    const target = toNotificationTarget(item.link);
    navigate(target.path, { state: target.state });
  };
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
        isAdmin={team.isAdmin}
      />
      <div className="flex min-w-0 flex-1 flex-col bg-surface">
        <Header
          teams={teams}
          currentTeamId={team.teamId}
          projects={projectOptions}
          currentProjectId={project?.projectId}
          canAddProject={canUploadDocument(team)}
          notifications={notificationItems.map((item) => ({
            id: item.notificationId,
            title: item.title,
            read: item.read,
            createdAt: item.createdAt,
          }))}
          notificationUnread={notificationsQuery.data?.unread ?? 0}
          notificationNow={new Date().toISOString()}
          isNotificationMenuOpen={isNotificationMenuOpen}
          onNotificationMenuOpenChange={setIsNotificationMenuOpen}
          onNotificationOpen={openNotification}
          onNotificationReadAll={() => readNotifications.mutate([])}
          userName={me.name}
          userJobLabel={team.jobs.map((job) => JOB_LABEL[job]).join(' · ')}
          onTeamSelect={setCurrentTeamId}
          onProjectSelect={setCurrentProjectId}
          onLogout={() => logout.mutate()}
        />
        <main className="flex-1 px-8 py-10">
          <Outlet />
        </main>
        <NotificationBanners
          items={notificationsQuery.data?.items}
          isMenuOpen={isNotificationMenuOpen}
          onOpen={openNotification}
          onShowAll={() => setIsNotificationMenuOpen(true)}
        />
      </div>
    </div>
  );
};

export default PageLayout;
