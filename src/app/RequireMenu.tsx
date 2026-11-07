import { Navigate, Outlet } from 'react-router';

import { useMember } from '@/features/auth/member';
import { canSeeMenu } from '@/lib/permission';

import type { Menu } from '@/types/code';

interface RequireMenuProps {
  menu?: Menu;
  isOwnerOnly?: boolean;
}

// 사이드바에 없는 메뉴를 주소로 바로 열면 홈으로 (사이드바와 같은 기준)
const RequireMenu = ({ menu, isOwnerOnly }: RequireMenuProps) => {
  const { team } = useMember();

  if (!canSeeMenu({ menu, isOwnerOnly }, team)) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
};

export default RequireMenu;
