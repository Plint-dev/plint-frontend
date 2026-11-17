import { useMemo } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';

import AuthCard from '@/components/auth/AuthCard';
import Button from '@/components/ui/Button';
import { useMe } from '@/features/auth/hooks';
import { MemberContext, pickCurrentTeam } from '@/features/auth/member';
import LandingPage from '@/pages/landing/LandingPage';
import { useAuthStore } from '@/store/authStore';
import { useTeamStore } from '@/store/teamStore';

// 로그인 후 화면 가드
// 로그인 안 함 → 홈 주소(/)는 소개(랜딩) 화면을 그 자리에서 보여 주고, 다른 주소는 로그인 · 합류한 팀이 없음 → 가입 후 선택
// 초대를 수락하면 도메인 · 초대 메일 확인으로 바로 합류해서 승인 대기 화면이 없음 (서버 로그인 결과와 같음)
const RequireMember = () => {
  const { pathname } = useLocation();
  const isLoggedIn = useAuthStore((state) => Boolean(state.accessToken));
  const currentTeamId = useTeamStore((state) => state.currentTeamId);
  const { data: me, isError, refetch, isRefetching } = useMe();

  const member = useMemo(() => {
    if (!me) return null;
    const activeTeams = me.teams.filter((team) => team.status === 'ACTIVE');
    const team = pickCurrentTeam(activeTeams, currentTeamId);
    return team ? { me, activeTeams, team } : null;
  }, [me, currentTeamId]);

  if (!isLoggedIn) {
    return pathname === '/' ? (
      <LandingPage />
    ) : (
      <Navigate to="/login" replace />
    );
  }

  if (!me) {
    if (!isError) return null;
    return (
      <AuthCard title="내 정보를 불러오지 못했어요">
        <p className="text-sm leading-normal text-fg-sub">
          잠시 후 다시 시도해 주세요.
        </p>
        <Button
          size="lg"
          className="w-full"
          isLoading={isRefetching}
          onClick={() => void refetch()}
        >
          다시 시도
        </Button>
      </AuthCard>
    );
  }

  if (!member) return <Navigate to="/onboarding" replace />;

  return (
    <MemberContext value={member}>
      <Outlet />
    </MemberContext>
  );
};

export default RequireMember;
