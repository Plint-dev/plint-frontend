import { NavLink, useLocation } from 'react-router';

import { cn } from '@/lib/cn';

// 운영 콘솔 사이드바 (팀 화면 사이드바와 따로)
const AdminSidebar = () => {
  const { pathname } = useLocation();
  // 신고 목록에서 연 공고도 공고 신고 메뉴에 표시
  const isPostOpen = pathname.startsWith('/admin/job-posts/');
  return (
    <aside className="sticky top-0 flex h-screen w-66 shrink-0 flex-col gap-1 border-r border-line bg-admin-side p-4">
      <p className="flex h-10 shrink-0 items-center gap-2 px-3 leading-normal">
        <span className="text-[15px] font-semibold">Plint</span>
        <span className="rounded bg-dark px-1.5 py-px text-[11px] font-medium text-white">
          관리자
        </span>
      </p>
      <nav
        aria-labelledby="admin-nav-ops"
        className="flex flex-1 flex-col gap-1"
      >
        <p
          id="admin-nav-ops"
          className="px-3 pt-3 pb-1 text-[11px] leading-normal font-medium text-fg-faint"
        >
          운영
        </p>
        <NavLink
          to="/admin/notices"
          className={({ isActive }) =>
            cn(
              'flex h-10 items-center rounded-lg px-3 text-sm leading-normal focus-visible:outline-2 focus-visible:outline-primary',
              isActive
                ? 'bg-admin-active font-semibold'
                : 'hover:bg-admin-active',
            )
          }
        >
          공지사항
        </NavLink>
        <NavLink
          to="/admin/service-feedbacks"
          className={({ isActive }) =>
            cn(
              'flex h-10 items-center rounded-lg px-3 text-sm leading-normal focus-visible:outline-2 focus-visible:outline-primary',
              isActive
                ? 'bg-admin-active font-semibold'
                : 'hover:bg-admin-active',
            )
          }
        >
          사용자 피드백
        </NavLink>
        <NavLink
          to="/admin/job-post-reports"
          className={({ isActive }) =>
            cn(
              'flex h-10 items-center rounded-lg px-3 text-sm leading-normal focus-visible:outline-2 focus-visible:outline-primary',
              isActive || isPostOpen
                ? 'bg-admin-active font-semibold'
                : 'hover:bg-admin-active',
            )
          }
        >
          공고 신고
        </NavLink>
      </nav>
    </aside>
  );
};

export default AdminSidebar;
