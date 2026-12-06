import type { ReactNode } from 'react';
import { NavLink } from 'react-router';

import { cn } from '@/lib/cn';

interface SidebarLinkProps {
  to: string;
  isSub?: boolean;
  children: ReactNode;
}

const SidebarLink = ({ to, isSub = false, children }: SidebarLinkProps) => {
  return (
    <NavLink
      to={to}
      end={to === '/'}
      className={({ isActive }) =>
        cn(
          'flex items-center gap-2.5 rounded-lg pr-3 leading-normal text-fg focus-visible:outline-2 focus-visible:outline-primary',
          isSub ? 'h-9 pl-[38px] text-[13px]' : 'h-10 pl-3 text-sm',
          isActive
            ? 'bg-nav-active font-semibold text-[var(--nav-active-fg,var(--color-fg))]'
            : 'hover:bg-sidebar-hover',
        )
      }
    >
      {children}
    </NavLink>
  );
};

export default SidebarLink;
