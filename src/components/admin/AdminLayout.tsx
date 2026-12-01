import { Fragment } from 'react';
import { useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router';

import AdminSidebar from '@/components/admin/AdminSidebar';
import NotificationMenu from '@/components/layout/NotificationMenu';
import ThemeControl from '@/components/layout/ThemeControl';
import Avatar from '@/components/ui/Avatar';
import Dropdown from '@/components/ui/Dropdown';
import DropdownDivider from '@/components/ui/DropdownDivider';
import DropdownItem from '@/components/ui/DropdownItem';
import { useLogout, useMe } from '@/features/auth/hooks';
import {
  useNotifications,
  useReadNotifications,
} from '@/features/notification/hooks';
import { toNotificationTarget } from '@/features/notification/link';

// 상단 바 위치 표시: 운영 콘솔 / 공지사항 (/ 공지 올리기 · 공지 수정) · 운영 콘솔 / 사용자 피드백 · 공고 신고
const getCrumbs = (pathname: string) => {
  if (pathname.startsWith('/admin/job-posts/')) {
    return [
      { label: '운영 콘솔' },
      { label: '공고 신고', to: '/admin/job-post-reports' },
      { label: '공고' },
    ];
  }
  if (pathname.startsWith('/admin/job-post-reports')) {
    return [
      { label: '운영 콘솔' },
      { label: '공고 신고', to: '/admin/job-post-reports' },
    ];
  }
  if (pathname.startsWith('/admin/service-feedbacks')) {
    return [
      { label: '운영 콘솔' },
      { label: '사용자 피드백', to: '/admin/service-feedbacks' },
    ];
  }
  const crumbs: { label: string; to?: string }[] = [
    { label: '운영 콘솔' },
    { label: '공지사항', to: '/admin/notices' },
  ];
  if (pathname.endsWith('/new')) crumbs.push({ label: '공지 올리기' });
  if (pathname.endsWith('/edit')) crumbs.push({ label: '공지 수정' });
  return crumbs;
};

// 운영 콘솔 공통 틀 (관리자 사이드바 + 상단 바). RequireOperator 안에서만 씀
const AdminLayout = () => {
  const { pathname } = useLocation();
  const { data: me } = useMe();
  const logout = useLogout();
  const crumbs = getCrumbs(pathname);
  const navigate = useNavigate();
  // 운영자 알림 (새 사용자 피드백 · 새 공고 신고). 팀 화면과 같은 종 메뉴
  const notificationsQuery = useNotifications();
  const readNotifications = useReadNotifications();
  const notificationItems = notificationsQuery.data?.items ?? [];
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const openNotification = (id: number) => {
    const item = notificationItems.find(
      (notification) => notification.notificationId === id,
    );
    if (!item) return;
    if (!item.read) readNotifications.mutate([id]);
    navigate(toNotificationTarget(item.link).path);
  };

  return (
    <div className="flex min-h-screen">
      <AdminSidebar />
      <div className="flex min-w-0 flex-1 flex-col bg-surface">
        <nav
          aria-label="현재 위치"
          className="sticky top-0 z-10 flex h-14 shrink-0 items-center border-b border-line bg-surface px-8"
        >
          <ol className="flex items-center gap-2 text-[13px] leading-normal">
            {crumbs.map((crumb, index) => {
              const isLast = index === crumbs.length - 1;
              return (
                <Fragment key={crumb.label}>
                  {index > 0 && (
                    <li aria-hidden="true" className="text-fg-sub">
                      /
                    </li>
                  )}
                  <li className="font-medium">
                    {crumb.to && !isLast ? (
                      <Link to={crumb.to} className="hover:underline">
                        {crumb.label}
                      </Link>
                    ) : (
                      <span aria-current={isLast ? 'page' : undefined}>
                        {crumb.label}
                      </span>
                    )}
                  </li>
                </Fragment>
              );
            })}
          </ol>
          {/* 팀 화면 상단 바와 같은 내 메뉴: 이름 · 이메일, 화면 테마, 로그아웃 */}
          <div className="mr-2 ml-auto">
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
              isOpen={isNotificationOpen}
              onOpenChange={setIsNotificationOpen}
              triggerClassName="relative flex size-8 cursor-pointer items-center justify-center rounded-md hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
            />
          </div>
          <div>
            <Dropdown
              align="right"
              triggerLabel={`${me?.name ?? ''} 메뉴`}
              triggerClassName="cursor-pointer rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              trigger={<Avatar name={me?.name ?? ''} />}
            >
              <div className="px-2.5 py-2 leading-normal">
                <p className="text-[13px] font-medium">{me?.name}</p>
                <p className="text-xs text-fg-sub">{me?.email}</p>
              </div>
              <DropdownDivider />
              <ThemeControl />
              <DropdownDivider />
              <DropdownItem
                disabled={logout.isPending}
                onClick={() => logout.mutate()}
              >
                로그아웃
              </DropdownItem>
            </Dropdown>
          </div>
        </nav>
        <main className="flex-1 [--page-sticky-top:3.5rem] [--page-top:2.5rem] [--page-x:2rem]">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
