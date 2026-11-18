import { Link, NavLink } from 'react-router';

import { cn } from '@/lib/cn';

interface AdminSidebarProps {
  name: string;
  email: string;
}

// 운영 콘솔 사이드바 (팀 화면 사이드바와 따로)
const AdminSidebar = ({ name, email }: AdminSidebarProps) => (
  <aside className="sticky top-0 flex h-screen w-66 shrink-0 flex-col gap-1 border-r border-line bg-admin-side p-4">
    <p className="flex h-10 shrink-0 items-center gap-2 px-3 leading-normal">
      <span className="text-[15px] font-semibold">Plint</span>
      <span className="rounded bg-dark px-1.5 py-px text-[11px] font-medium text-white">
        관리자
      </span>
    </p>
    <nav aria-labelledby="admin-nav-ops" className="flex flex-1 flex-col gap-1">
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
    </nav>
    <Link
      to="/"
      className="flex h-10 shrink-0 items-center rounded-lg px-3 text-[13px] leading-normal text-fg-sub hover:bg-admin-active focus-visible:outline-2 focus-visible:outline-primary"
    >
      ← Plint로 돌아가기
    </Link>
    <div className="flex shrink-0 items-center gap-2.5 border-t border-line px-3 pt-3 pb-1">
      <span
        aria-hidden="true"
        className="flex size-8 shrink-0 items-center justify-center rounded-full bg-admin-active text-[13px] leading-normal font-semibold"
      >
        {name.charAt(0)}
      </span>
      <div className="flex min-w-0 flex-col leading-normal">
        <p className="truncate text-[13px] font-semibold">{name}</p>
        <p className="truncate text-[11px] text-fg-sub">{email}</p>
      </div>
    </div>
  </aside>
);

export default AdminSidebar;
