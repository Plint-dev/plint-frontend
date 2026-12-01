import { Fragment } from 'react';
import { Link, Outlet, useLocation } from 'react-router';

import AdminSidebar from '@/components/admin/AdminSidebar';
import { useLogout, useMe } from '@/features/auth/hooks';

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

  return (
    <div className="flex min-h-screen">
      <AdminSidebar
        name={me?.name ?? ''}
        email={me?.email ?? ''}
        isLoggingOut={logout.isPending}
        onLogout={() => logout.mutate()}
      />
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
        </nav>
        <main className="flex-1 [--page-sticky-top:3.5rem] [--page-top:2.5rem] [--page-x:2rem]">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

export default AdminLayout;
