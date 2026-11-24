import { Navigate, Outlet } from 'react-router';

import { getFirstMenuPath } from '@/components/layout/menu';
import { useMember } from '@/features/auth/member';
import { canSeeMenu } from '@/lib/permission';

import type { MeTeam } from '@/features/auth/types';
import type { Menu } from '@/types/code';

interface RequireMenuProps {
  menu?: Menu;
  isOwnerOnly?: boolean;
  isAdminOnly?: boolean;
  isTeamSetting?: boolean;
  // 메뉴 안에서 더 좁은 권한이 필요한 화면 (예: 기획서 올리기는 관리자 + 기획)
  allow?: (team: MeTeam) => boolean;
}

// 사이드바에 없는 메뉴 · 권한 없는 화면을 주소로 바로 열면 볼 수 있는 첫 메뉴로 (사이드바와 같은 기준)
// 보통 홈이고, 홈이 없는 직무(디자인 · QA)는 기획서로
const RequireMenu = ({
  menu,
  isOwnerOnly,
  isAdminOnly,
  isTeamSetting,
  allow,
}: RequireMenuProps) => {
  const { team } = useMember();
  const hasMenu =
    (menu === undefined && !isOwnerOnly && !isAdminOnly && !isTeamSetting) ||
    canSeeMenu({ menu, isOwnerOnly, isAdminOnly, isTeamSetting }, team);

  if (!hasMenu || (allow && !allow(team))) {
    return <Navigate to={getFirstMenuPath(team)} replace />;
  }
  return <Outlet />;
};

export default RequireMenu;
