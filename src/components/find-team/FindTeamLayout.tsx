import { Navigate, NavLink, Outlet } from 'react-router';

import { cn } from '@/lib/cn';
import { useAuthStore } from '@/store/authStore';

const NAV = [
  { to: '/find-team', label: '공고 목록', end: true },
  { to: '/find-team/applications', label: '내 지원 현황' },
  { to: '/find-team/profile', label: '내 프로필' },
];

// 18 팀 찾기: 아직 팀이 없는 사람용이라 사이드바 대신 위쪽 메뉴만. 로그인해야 들어옴
const FindTeamLayout = () => {
  const user = useAuthStore((state) => state.user);
  const isLoggedIn = useAuthStore((state) => Boolean(state.accessToken));
  if (!isLoggedIn) {
    return <Navigate to="/login" replace />;
  }
  const name = user?.name ?? '';

  return (
    // 화면 끝까지 늘린 윗부분 선(PageTop bleed)이 가로 스크롤을 만들지 않게. clip은 sticky를 깨지 않음
    <div className="min-h-screen overflow-x-clip bg-surface">
      <header className="sticky top-0 z-10 flex h-14 items-center gap-6 border-b border-line bg-surface px-8">
        <span className="text-[15px] leading-normal font-semibold">Plint</span>
        <nav aria-label="팀 찾기 메뉴" className="flex gap-6">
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
        <span className="ml-auto flex items-center gap-3 text-[13px] leading-normal text-fg-sub">
          {/* TODO: 알림 목록 화면(#61) 연결 */}
          알림 1
          <span
            aria-label={`${name} 메뉴`}
            className="flex size-7 items-center justify-center rounded-full bg-avatar text-xs font-medium text-fg"
          >
            {name.slice(0, 1)}
          </span>
        </span>
      </header>
      <main className="mx-auto flex w-full max-w-[1080px] flex-col px-8 py-12 [--page-sticky-top:3.5rem] [--page-top:3rem] [--page-x:2rem]">
        <Outlet />
      </main>
    </div>
  );
};

export default FindTeamLayout;
