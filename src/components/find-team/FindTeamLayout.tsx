import { useState } from 'react';
import { Link, Navigate, NavLink, Outlet, useNavigate } from 'react-router';

import NotificationMenu from '@/components/layout/NotificationMenu';
import Avatar from '@/components/ui/Avatar';
import Dropdown from '@/components/ui/Dropdown';
import DropdownDivider from '@/components/ui/DropdownDivider';
import DropdownItem from '@/components/ui/DropdownItem';
import { useLogout, useMe } from '@/features/auth/hooks';
import { pickCurrentTeam } from '@/features/auth/member';
import {
  useNotifications,
  useReadNotifications,
} from '@/features/notification/hooks';
import { toNotificationTarget } from '@/features/notification/link';
import { cn } from '@/lib/cn';
import { useAuthStore } from '@/store/authStore';
import { useTeamStore } from '@/store/teamStore';

const FOCUS_CLASS =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

const NAV = [
  { to: '/find-team', label: '공고 목록', end: true },
  { to: '/find-team/applications', label: '내 지원 현황' },
  { to: '/find-team/profile', label: '내 프로필' },
];

// 18 팀 찾기: 아직 팀이 없는 사람용이라 사이드바 대신 위쪽 메뉴만. 로그인해야 들어옴
const FindTeamLayout = () => {
  const user = useAuthStore((state) => state.user);
  const isLoggedIn = useAuthStore((state) => Boolean(state.accessToken));
  const currentTeamId = useTeamStore((state) => state.currentTeamId);
  const setCurrentTeamId = useTeamStore((state) => state.setCurrentTeamId);
  const setCurrentProjectId = useTeamStore(
    (state) => state.setCurrentProjectId,
  );
  const navigate = useNavigate();
  const logout = useLogout();
  const { data: me } = useMe();
  const notificationsQuery = useNotifications(isLoggedIn);
  const readNotifications = useReadNotifications();
  const [isNotificationMenuOpen, setIsNotificationMenuOpen] = useState(false);
  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }
  const name = me?.name ?? user?.name ?? '';
  const notificationItems = notificationsQuery.data?.items ?? [];
  // 마이페이지는 팀 화면 안에 있어서 합류한 팀이 있을 때만
  const activeTeams =
    me?.teams.filter((team) => team.status === 'ACTIVE') ?? [];
  const hasTeam = activeTeams.length > 0;
  // 지금 팀의 관리자(대표 관리자 포함)는 모집 공고를 볼 수 없음 → 팀 홈으로 (사이드바 · 마이페이지 진입점도 숨김)
  const currentTeam = pickCurrentTeam(activeTeams, currentTeamId);
  if (currentTeam && (currentTeam.isAdmin || currentTeam.isOwner)) {
    return <Navigate to="/" replace />;
  }

  // 팀 화면 헤더와 같게: 읽음 처리하고, 팀 · 프로젝트 알림이면 그쪽으로 바꾼 뒤 그 화면으로
  const openNotification = (id: number) => {
    const item = notificationItems.find(
      (notification) => notification.notificationId === id,
    );
    if (!item) return;
    if (!item.read) readNotifications.mutate([id]);
    const { teamId, projectId } = item.link;
    if (teamId !== undefined) setCurrentTeamId(teamId);
    if (projectId !== undefined) setCurrentProjectId(projectId);
    const target = toNotificationTarget(item.link);
    navigate(target.path, { state: target.state });
  };

  return (
    // 화면 끝까지 늘린 윗부분 선(PageTop bleed)이 가로 스크롤을 만들지 않게. clip은 sticky를 깨지 않음
    <div className="min-h-screen overflow-x-clip bg-surface">
      <header className="sticky top-0 z-10 flex h-14 items-center gap-6 border-b border-line bg-surface px-8">
        <span className="text-[15px] leading-normal font-semibold">Plint</span>
        <nav aria-label="모집 공고 메뉴" className="flex gap-6">
          {NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn(
                  'text-[13px] leading-normal',
                  isActive
                    ? 'font-semibold text-fg'
                    : 'text-fg-sub hover:text-fg',
                )
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {/* 팀이 있으면 지금 팀 화면으로 돌아가기 */}
          {currentTeam && (
            <Link
              to="/"
              className={`flex h-8 max-w-56 items-center gap-1 rounded-md px-2.5 text-[13px] leading-normal font-medium text-fg-sub hover:bg-secondary hover:text-fg ${FOCUS_CLASS}`}
            >
              <span aria-hidden="true">←</span>
              <span className="truncate">{currentTeam.teamName}</span>
              <span className="shrink-0">팀으로 돌아가기</span>
            </Link>
          )}
          <NotificationMenu
            notifications={notificationItems.map((item) => ({
              id: item.notificationId,
              title: item.title,
              read: item.read,
              createdAt: item.createdAt,
            }))}
            unread={notificationsQuery.data?.unread ?? 0}
            now={new Date().toISOString()}
            onOpen={openNotification}
            onReadAll={() => readNotifications.mutate([])}
            isOpen={isNotificationMenuOpen}
            onOpenChange={setIsNotificationMenuOpen}
            triggerClassName={`relative flex size-8 cursor-pointer items-center justify-center rounded-md hover:bg-secondary ${FOCUS_CLASS}`}
          />
          <Dropdown
            align="right"
            triggerLabel={`${name} 메뉴`}
            triggerClassName={`cursor-pointer rounded-full ${FOCUS_CLASS}`}
            trigger={<Avatar name={name} />}
          >
            <div className="px-2.5 py-2 leading-normal">
              <p className="text-[13px] font-medium">{name}</p>
              {me?.email && <p className="text-xs text-fg-sub">{me.email}</p>}
            </div>
            <DropdownDivider />
            {hasTeam && (
              <DropdownItem onClick={() => navigate('/mypage')}>
                마이페이지
              </DropdownItem>
            )}
            <DropdownItem onClick={() => logout.mutate()}>
              로그아웃
            </DropdownItem>
          </Dropdown>
        </div>
      </header>
      <main className="mx-auto flex w-full max-w-[1080px] flex-col px-8 py-12 [--page-sticky-top:3.5rem] [--page-top:3rem] [--page-x:2rem]">
        <Outlet />
      </main>
    </div>
  );
};

export default FindTeamLayout;
