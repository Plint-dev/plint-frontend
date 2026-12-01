import { useEffect, useRef, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router';

import Header from '@/components/layout/Header';
import { getSwitchPath } from '@/components/layout/menu';
import NotificationBanners from '@/components/layout/NotificationBanners';
import Sidebar from '@/components/layout/Sidebar';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import RuleRecheckLock from '@/components/team-rule/RuleRecheckLock';
import { useLogout } from '@/features/auth/hooks';
import { useMember } from '@/features/auth/member';
import {
  useNotifications,
  useReadNotifications,
} from '@/features/notification/hooks';
import { toNotificationTarget } from '@/features/notification/link';
import { useCurrentProject, useProjects, useTeam } from '@/features/team/hooks';
import { applyBrandColor } from '@/lib/brandColor';
import { withEuro } from '@/lib/josa';
import { canUploadDocument } from '@/lib/permission';
import { useLeaveGuardStore } from '@/store/leaveGuardStore';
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
  // 저장한 회사 색상 · 로고
  const teamQuery = useTeam(team.teamId);
  const teamInfo = teamQuery.data;
  // 로고 링크는 1시간 뒤 만료돼서, 못 불러오면 팀 정보를 다시 받아 새 링크로 (파일이 없을 때 반복하지 않게 1분에 한 번)
  const logoRefetchedAt = useRef(0);
  const refreshLogo = () => {
    const now = Date.now();
    if (now - logoRefetchedAt.current < 60 * 1000) return;
    logoRefetchedAt.current = now;
    void teamQuery.refetch();
  };
  const brandColor = teamInfo?.brandColor ?? null;
  useEffect(() => {
    applyBrandColor(brandColor);
  }, [brandColor]);
  useEffect(() => () => applyBrandColor(null), []);
  const logout = useLogout();
  const navigate = useNavigate();
  const location = useLocation();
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
    // 다른 팀 · 프로젝트로 바뀌는 알림이면 올리던 중 확인을 받고 바꿈 (TC-10)
    useLeaveGuardStore.getState().request(() => {
      if (teamId !== undefined && teamId !== team.teamId) {
        setCurrentTeamId(teamId);
      }
      if (projectId !== undefined) setCurrentProjectId(projectId);
      const target = toNotificationTarget(item.link);
      navigate(target.path, { state: target.state });
    });
  };

  // 02m~02p 상단 바 팀 · 프로젝트 바꾸기. 확인 창에서 '이동'을 눌러야 바뀜
  // pendingTeamId: 다른 팀을 골라 그 팀의 프로젝트를 고르는 중 · pickedProjectId: 이동 확인 중인 프로젝트
  const [pendingTeamId, setPendingTeamId] = useState<number | null>(null);
  const [pickedProjectId, setPickedProjectId] = useState<number | null>(null);
  const [isProjectMenuOpen, setIsProjectMenuOpen] = useState(false);
  // 이동할 때마다 늘려 화면을 새로 그림 (같은 주소여도 고른 버전 · 입력 중인 글 등 이전 프로젝트 상태를 버림)
  const [switchCount, setSwitchCount] = useState(0);
  // 프로젝트를 골라 목록이 닫히는 것과 바깥 클릭 · Esc로 닫는 것(취소)을 구분
  const isPickingRef = useRef(false);
  const pendingProjectsQuery = useProjects(
    pendingTeamId ?? 0,
    pendingTeamId !== null,
  );
  const pendingProjects =
    pendingTeamId === null ? undefined : pendingProjectsQuery.data;
  // 고른 팀에 프로젝트가 없으면 목록 없이 바로 확인 창 (02p)
  const isEmptyTeam = pendingProjects?.length === 0;
  const isSwitchConfirmOpen = pickedProjectId !== null || isEmptyTeam;
  const pendingTeamName =
    activeTeams.find((item) => item.teamId === pendingTeamId)?.teamName ?? '';
  const pickedProjectName =
    (pendingTeamId === null ? projects : (pendingProjects ?? [])).find(
      (item) => item.projectId === pickedProjectId,
    )?.name ?? '';

  // 취소 · 닫기: 상단 바를 원래 팀 · 프로젝트로 되돌림
  const resetSwitch = () => {
    setPendingTeamId(null);
    setPickedProjectId(null);
    setIsProjectMenuOpen(false);
  };

  const selectTeam = (teamId: number) => {
    // 지금 팀을 다시 고르면 아무 일 없음
    if (teamId === team.teamId) {
      resetSwitch();
      return;
    }
    setPendingTeamId(teamId);
    setPickedProjectId(null);
    setIsProjectMenuOpen(true);
  };

  const selectProject = (projectId: number) => {
    isPickingRef.current = true;
    // 같은 팀에서 지금 프로젝트를 다시 고르면 아무 일 없음
    if (pendingTeamId === null && projectId === project?.projectId) return;
    setPickedProjectId(projectId);
  };

  const changeProjectMenuOpen = (isOpen: boolean) => {
    setIsProjectMenuOpen(isOpen);
    const isPicked = isPickingRef.current;
    isPickingRef.current = false;
    // 다른 팀의 프로젝트를 고르지 않고 닫으면 취소
    if (!isOpen && !isPicked && pendingTeamId !== null) resetSwitch();
  };

  // 이동: 같은 메뉴 화면으로 (상세면 목록, 볼 수 없는 메뉴면 RequireMenu가 첫 메뉴로). 프로젝트 없는 팀은 팀 홈
  const performSwitch = (
    teamId: number | null,
    projectId: number | null,
    path: string,
  ) => {
    if (teamId !== null) setCurrentTeamId(teamId);
    if (projectId !== null) setCurrentProjectId(projectId);
    setSwitchCount((count) => count + 1);
    navigate(path);
  };
  const switchPath = isEmptyTeam ? '/' : getSwitchPath(location.pathname);
  // 기획서를 올리던 중(분석 시작 전)이면 그 화면의 나가기 확인을 한 번 더 받고 바꿈 (TC-10)
  const confirmSwitch = () => {
    const teamId = pendingTeamId;
    const projectId = pickedProjectId;
    resetSwitch();
    useLeaveGuardStore
      .getState()
      .request(() => performSwitch(teamId, projectId, switchPath));
  };

  // 프로젝트 추가: 다른 팀을 고르는 중이면 그 팀으로 바꾼 뒤 기획서 올리기로 (그 팀에서 올릴 수 있을 때만)
  const projectAddTeam =
    pendingTeamId === null
      ? team
      : activeTeams.find((item) => item.teamId === pendingTeamId);
  const canAddProject =
    projectAddTeam !== undefined && canUploadDocument(projectAddTeam);
  const goToAddProject = (teamId: number | null) => {
    useLeaveGuardStore.getState().request(() => {
      if (teamId !== null) {
        setCurrentTeamId(teamId);
        setSwitchCount((count) => count + 1);
      }
      navigate('/documents/upload');
    });
  };
  // 다른 팀에 추가하면 그 팀으로 바뀌므로 한 번 묻고 (지금 팀이면 바로)
  const [addTeam, setAddTeam] = useState<{ id: number; name: string } | null>(
    null,
  );
  const addProject = () => {
    const teamId = pendingTeamId;
    const teamName = pendingTeamName;
    resetSwitch();
    setIsProjectMenuOpen(false);
    if (teamId === null) {
      goToAddProject(null);
      return;
    }
    setAddTeam({ id: teamId, name: teamName });
  };

  const switchTitle = isEmptyTeam
    ? `${withEuro(pendingTeamName)} 이동할까요?`
    : pendingTeamId !== null
      ? `${pendingTeamName} · ${withEuro(pickedProjectName)} 이동할까요?`
      : `${withEuro(pickedProjectName)} 이동할까요?`;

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
        teamName={team.teamName}
        logoUrl={teamInfo?.logoUrl ?? null}
        onLogoError={refreshLogo}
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
          pendingTeamId={pendingTeamId}
          pendingProjects={pendingProjects?.map(({ projectId, name }) => ({
            id: projectId,
            name,
          }))}
          isPendingProjectsError={pendingProjectsQuery.isError}
          pickedProjectId={pickedProjectId}
          isProjectMenuOpen={isProjectMenuOpen && !isSwitchConfirmOpen}
          onProjectMenuOpenChange={changeProjectMenuOpen}
          onTeamSelect={selectTeam}
          onProjectSelect={selectProject}
          onProjectAdd={canAddProject ? addProject : undefined}
          onLogout={() => logout.mutate()}
        />
        {/* 화면 윗부분 고정(PageTop)이 본문 여백을 덮는 데 쓰는 값 */}
        <main
          key={switchCount}
          className="flex-1 px-8 py-10 [--page-sticky-top:3.5rem] [--page-top:2.5rem] [--page-x:2rem]"
        >
          <Outlet />
        </main>
        {/* 팀 규칙 저장 뒤 재검사가 끝날 때까지 화면 전체를 막음 */}
        <RuleRecheckLock />
        <ConfirmDialog
          isOpen={addTeam !== null}
          title={`'${addTeam?.name ?? ''}'에 프로젝트를 추가할까요?`}
          description="이 팀으로 이동해서 기획서를 올려요."
          confirmLabel="추가"
          onConfirm={() => {
            const teamId = addTeam?.id ?? null;
            setAddTeam(null);
            goToAddProject(teamId);
          }}
          onCancel={() => setAddTeam(null)}
        />
        <ConfirmDialog
          isOpen={isSwitchConfirmOpen}
          title={switchTitle}
          description={
            isEmptyTeam
              ? '이 팀에는 아직 프로젝트가 없어요. 이동하면 팀 홈으로 가요.'
              : '보던 화면은 이 프로젝트의 같은 메뉴로 바뀌어요.'
          }
          confirmLabel="이동"
          onConfirm={confirmSwitch}
          onCancel={resetSwitch}
        />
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
