import { useId, useState } from 'react';
import { useLocation } from 'react-router';

import { MENU_GROUPS } from '@/components/layout/menu';
import SidebarLink from '@/components/layout/SidebarLink';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Avatar from '@/components/ui/Avatar';
import { cn } from '@/lib/cn';
import { canSeeMenu } from '@/lib/permission';
import { JOB, JOB_LABEL } from '@/types/code';

import type { MenuItem, MenuKey } from '@/components/layout/menu';
import type { Job, Menu } from '@/types/code';

interface MenuBadge {
  label: string;
  tone: 'conflict' | 'warning';
}

interface SidebarProps {
  userName: string;
  jobs: Job[];
  menus: Menu[];
  isOwner: boolean;
  isAdmin: boolean;
  badges?: Partial<Record<MenuKey, MenuBadge>>;
}

const BADGE_TONE_CLASS: Record<MenuBadge['tone'], string> = {
  conflict: 'text-conflict',
  warning: 'text-warning',
};

const Sidebar = ({
  userName,
  jobs,
  menus,
  isOwner,
  isAdmin,
  badges = {},
}: SidebarProps) => {
  const { pathname } = useLocation();
  const groupIdPrefix = useId();
  const [isSubMenuOpen, setIsSubMenuOpen] = useState(() =>
    pathname.startsWith('/documents'),
  );

  const visibleGroups = MENU_GROUPS.map((group) => ({
    ...group,
    items: group.items.filter((item) =>
      canSeeMenu(item, { menus, isOwner, isAdmin }),
    ),
  })).filter((group) => group.items.length > 0);

  const renderBadge = (key: MenuKey) => {
    const badge = badges[key];
    if (!badge) return null;

    return (
      <span
        className={cn(
          'ml-auto text-xs font-medium',
          BADGE_TONE_CLASS[badge.tone],
        )}
      >
        {badge.label}
      </span>
    );
  };

  const renderItem = (item: MenuItem) => {
    if (!item.children) {
      return (
        <li key={item.key}>
          <SidebarLink to={item.path}>
            {item.label}
            {renderBadge(item.key)}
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
              ? 'bg-nav-active font-semibold'
              : 'hover:bg-secondary',
          )}
        >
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
    <aside className="sticky top-0 flex h-screen w-66 shrink-0 flex-col border-r border-sidebar-line bg-page px-4 pt-5">
      <p className="flex h-10 shrink-0 items-center px-3 text-[15px] leading-normal font-semibold">
        Plint
      </p>
      <nav
        aria-label="메뉴"
        className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto pb-4"
      >
        {visibleGroups.map((group, index) => {
          const labelId = `${groupIdPrefix}-${index}`;

          return (
            <div key={group.label ?? index} className="flex flex-col gap-0.5">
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
      <div className="flex shrink-0 items-center gap-2.5 border-t border-line px-3 pt-4 pb-6">
        <Avatar name={userName} />
        <div className="flex min-w-0 flex-col leading-normal">
          <p className="truncate text-[13px] font-medium">{userName}</p>
          <p className="truncate text-xs text-fg-sub">
            {jobs.map((job) => JOB_LABEL[job]).join(' · ')}
          </p>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
