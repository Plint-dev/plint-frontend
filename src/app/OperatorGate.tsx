import { Navigate, Outlet, useLocation } from 'react-router';

import { useMe } from '@/features/auth/hooks';
import { useAuthStore } from '@/store/authStore';

// 운영자 계정이 그대로 머무는 곳: 운영 콘솔 · 로그인 흐름 (로그인 · 가입 · Google 콜백)
const OPERATOR_PATHS = ['/admin', '/login', '/signup', '/auth/callback'];

const isOperatorPath = (pathname: string) =>
  OPERATOR_PATHS.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );

// 모든 화면 바깥 가드. Plint 운영자(me.operator)는 서비스를 쓰지 않는 관리자 계정이라
// 운영 콘솔 밖(홈 · 온보딩 · 팀 찾기 · 마이페이지 · 없는 주소 등)에 오면 공지 목록으로 보냄
// 로그인 뒤 서버가 온보딩 · 홈으로 보내도 여기서 /me를 받은 뒤 바로 바꿔서 그 화면은 그려지지 않음
const OperatorGate = () => {
  const { pathname } = useLocation();
  const isLoggedIn = useAuthStore((state) => Boolean(state.accessToken));
  const { data: me, isPending, isError } = useMe();

  if (!isLoggedIn || isOperatorPath(pathname)) return <Outlet />;

  // 운영자인지 알기 전에는 화면을 그리지 않음 (불러오지 못하면 각 화면 가드가 처리)
  if (isPending && !isError) return null;
  if (me?.operator) return <Navigate to="/admin/notices" replace />;

  return <Outlet />;
};

export default OperatorGate;
