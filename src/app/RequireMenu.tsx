import { Navigate, Outlet } from 'react-router';

import { useMember } from '@/features/auth/member';
import { canSeeMenu } from '@/lib/permission';

import type { MeTeam } from '@/features/auth/types';
import type { Menu } from '@/types/code';

interface RequireMenuProps {
  menu?: Menu;
  isOwnerOnly?: boolean;
  // 메뉴 안에서 더 좁은 권한이 필요한 화면 (예: 기획서 올리기는 관리자 + 기획)
  allow?: (team: MeTeam) => boolean;
}

// 사이드바에 없는 메뉴 · 권한 없는 화면을 주소로 바로 열면 홈으로 (사이드바와 같은 기준)
const RequireMenu = ({ menu, isOwnerOnly, allow }: RequireMenuProps) => {
  const { team } = useMember();
  const hasMenu =
    (menu === undefined && !isOwnerOnly) ||
    canSeeMenu({ menu, isOwnerOnly }, team);

  if (!hasMenu || (allow && !allow(team))) {
    return <Navigate to="/" replace />;
  }
  return <Outlet />;
};

export default RequireMenu;
