import { NavLink, useLocation } from 'react-router';

import ThemeControl from '@/components/layout/ThemeControl';
import { cn } from '@/lib/cn';

interface AdminSidebarProps {
  name: string;
  email: string;
  isLoggingOut: boolean;
  onLogout: () => void;
}

// 운영 콘솔 사이드바 (팀 화면 사이드바와 따로)
const AdminSidebar = ({
  name,
  email,
  isLoggingOut,
  onLogout,
}: AdminSidebarProps) => {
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
      {/* 팀 화면 상단 바 메뉴와 같은 화면 테마 (이 브라우저에 저장, 팀 화면과 함께 바뀜) */}
      <div className="shrink-0 px-0.5 pb-2">
        <ThemeControl />
      </div>
      <div className="flex shrink-0 items-center gap-2.5 border-t border-line px-3 pt-3 pb-1">
        <span
          aria-hidden="true"
          className="flex size-8 shrink-0 items-center justify-center rounded-full bg-admin-active text-[13px] leading-normal font-semibold"
        >
          {name.charAt(0)}
        </span>
        <div className="flex min-w-0 flex-1 flex-col leading-normal">
          <p className="truncate text-[13px] font-semibold">{name}</p>
          <p className="truncate text-[11px] text-fg-sub">{email}</p>
        </div>
        <button
          type="button"
          disabled={isLoggingOut}
          onClick={onLogout}
          className="ml-auto shrink-0 cursor-pointer rounded-md px-2 py-1 text-xs leading-normal font-medium text-fg-sub hover:bg-admin-active focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-wait"
        >
          로그아웃
        </button>
      </div>
    </aside>
  );
};

export default AdminSidebar;
