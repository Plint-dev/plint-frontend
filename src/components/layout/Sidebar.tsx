import { useId, useState } from 'react';
import { Link, useLocation } from 'react-router';

import { MENU_GROUPS } from '@/components/layout/menu';
import MenuIcon from '@/components/layout/MenuIcon';
import SidebarLink from '@/components/layout/SidebarLink';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Avatar from '@/components/ui/Avatar';
import { cn } from '@/lib/cn';
import { canSeeMenu } from '@/lib/permission';
import { JOB, JOB_LABEL } from '@/types/code';

import type { MenuItem } from '@/components/layout/menu';
import type { Job, Menu } from '@/types/code';

interface SidebarProps {
  teamName: string;
  // 팀 로고 링크 (없으면 Plint 이름)
  logoUrl: string | null;
  // 로고를 못 불러왔을 때 (링크 만료 등)
  onLogoError: () => void;
  userName: string;
  jobs: Job[];
  menus: Menu[];
  isOwner: boolean;
  isAdmin: boolean;
}

// 가로가 세로의 이만큼보다 길면 글자 로고로 보고 팀 이름을 따로 쓰지 않음
const WIDE_LOGO_RATIO = 2;

// 다른 화면으로 나가는 링크 표시 (오른쪽 위 화살표)
const OutsideIcon = () => (
  <svg
    aria-hidden="true"
    width="14"
    height="14"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    className="text-fg-muted"
  >
    <path d="M5.5 10.5 10.5 5.5M6 5.5h4.5V10" />
  </svg>
);

const Sidebar = ({
  teamName,
  logoUrl,
  onLogoError,
  userName,
  jobs,
  menus,
  isOwner,
  isAdmin,
}: SidebarProps) => {
  const { pathname } = useLocation();
  const groupIdPrefix = useId();
  // 불러오지 못한 로고 링크 (Plint 이름으로 대신 보여 줌)
  const [brokenLogoUrl, setBrokenLogoUrl] = useState<string>();
  const [isWideLogo, setIsWideLogo] = useState(false);
  const [isSubMenuOpen, setIsSubMenuOpen] = useState(() =>
    pathname.startsWith('/documents'),
  );

  const visibleGroups = MENU_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) =>
      canSeeMenu(item, { menus, isOwner, isAdmin }),
    ),
  })).filter((group) => group.items.length > 0);

  const renderItem = (item: MenuItem) => {
    if (item.isOutside) {
      // 팀 화면 밖(팀 찾기)으로 가는 링크라 현재 위치 표시 없이 ↗ 아이콘
      return (
        <li key={item.key}>
          <Link
            to={item.path}
            className="flex h-10 items-center gap-2.5 rounded-lg pr-3 pl-3 text-sm leading-normal text-fg hover:bg-sidebar-hover focus-visible:outline-2 focus-visible:outline-primary"
          >
            <MenuIcon name={item.key} />
            {item.label}
            <OutsideIcon />
          </Link>
        </li>
      );
    }

    if (!item.children) {
      return (
        <li key={item.key}>
          <SidebarLink to={item.path}>
            <MenuIcon name={item.key} />
            {item.label}
          </SidebarLink>
        </li>
      );
    }

    // 하위 메뉴가 접혀 있을 땐 상위 메뉴에 현재 위치를 표시
    const isCurrentSection = pathname.startsWith(item.path);

    return (
      <li key={item.key}>
        <button
          type="button"
          aria-expanded={isSubMenuOpen}
          onClick={() => setIsSubMenuOpen((prev) => !prev)}
          className={cn(
            'flex h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-sm leading-normal text-fg focus-visible:outline-2 focus-visible:outline-primary',
            isCurrentSection && !isSubMenuOpen
              ? 'bg-nav-active font-semibold text-[var(--nav-active-fg,var(--color-fg))]'
              : 'hover:bg-sidebar-hover',
          )}
        >
          <MenuIcon name={item.key} />
          {item.label}
          <ArrowDownIcon
            size={14}
            className={cn(
              'ml-auto text-fg-muted',
              !isSubMenuOpen && '-rotate-90',
            )}
          />
        </button>
        {isSubMenuOpen && (
          <ul className="mt-0.5 flex flex-col gap-0.5">
            {item.children
              .filter(
                (child) =>
                  !child.jobs || child.jobs.some((job) => jobs.includes(job)),
              )
              .map((child) => (
                <li key={child.path}>
                  <SidebarLink to={child.path} isSub>
                    {(jobs.includes(JOB.PLANNER) && child.plannerLabel) ||
                      child.label}
                  </SidebarLink>
                </li>
              ))}
          </ul>
        )}
      </li>
    );
  };

  return (
    <aside
      data-brand-sidebar
      className="sticky top-0 flex h-screen w-66 shrink-0 flex-col border-r border-sidebar-line bg-sidebar px-4 text-fg pt-5"
    >
      {/* 팀 로고를 올리면 Plint 대신 팀 로고 · 이름. 로고 크기와 상관없이 칸 높이를 고정해 메뉴 시작 위치가 같게 */}
      {logoUrl && logoUrl !== brokenLogoUrl ? (
        <p className="mb-4 flex h-12 shrink-0 items-center gap-2.5 px-3 text-[15px] leading-normal font-semibold">
          <img
            src={logoUrl}
            alt={isWideLogo ? teamName : ''}
            onLoad={(event) => {
              const { naturalWidth, naturalHeight } = event.currentTarget;
              setIsWideLogo(naturalWidth > naturalHeight * WIDE_LOGO_RATIO);
            }}
            onError={() => {
              setBrokenLogoUrl(logoUrl);
              onLogoError();
            }}
            className={cn(
              'shrink-0 object-contain',
              // 바탕이 회사 색이라 투명 로고도 보이게 흰 바탕
              'rounded-md bg-white p-1',
              // 가로로 긴 로고는 너비도 막아 너무 커 보이지 않게
              isWideLogo ? 'h-7 w-auto max-w-40' : 'size-8',
            )}
          />
          {/* 가로로 긴 로고는 보통 이름이 들어 있어 로고만 */}
          {!isWideLogo && <span className="truncate">{teamName}</span>}
        </p>
      ) : (
        <p className="mb-4 flex h-12 shrink-0 items-center px-3 text-[15px] leading-normal font-semibold">
          Plint
        </p>
      )}
      <nav
        aria-label="메뉴"
        className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto pb-4"
      >
        {visibleGroups.map((group, index) => {
          const labelId = `${groupIdPrefix}-${index}`;

          return (
            <div
              key={group.label ?? index}
              className={cn(
                'flex flex-col gap-0.5',
                // 묶음 사이 간격. 홈 바로 아래는 간격만, 그 뒤 묶음은 위에 구분선
                index === 1 && 'mt-1.5',
                index > 1 && 'mt-3 border-t border-sidebar-line pt-1',
              )}
            >
              {group.label && (
                <p
                  id={labelId}
                  className="flex h-8 items-end px-3 text-[11px] leading-normal font-medium text-fg-faint"
                >
                  {group.label}
                </p>
              )}
              <ul
                aria-labelledby={group.label ? labelId : undefined}
                className="flex flex-col gap-0.5"
              >
                {group.items.map(renderItem)}
              </ul>
            </div>
          );
        })}
      </nav>
      <Link
        to="/mypage"
        aria-label={`${userName} 마이페이지`}
        className="flex shrink-0 items-center gap-2.5 border-t border-line px-3 pt-4 pb-6 focus-visible:outline-2 focus-visible:outline-primary"
      >
        <Avatar name={userName} />
        <div className="flex min-w-0 flex-col leading-normal">
          <p className="truncate text-[13px] font-medium">{userName}</p>
          <p className="truncate text-xs text-fg-sub">
            {jobs.map((job) => JOB_LABEL[job]).join(' · ')}
          </p>
        </div>
      </Link>
    </aside>
  );
};

export default Sidebar;
