import { useMemo } from 'react';
import { Navigate, Outlet } from 'react-router';

import AuthCard from '@/components/auth/AuthCard';
import Button from '@/components/ui/Button';
import { useMe } from '@/features/auth/hooks';
import { MemberContext, pickCurrentTeam } from '@/features/auth/member';
import { useAuthStore } from '@/store/authStore';
import { useTeamStore } from '@/store/teamStore';

// 로그인 후 화면 가드
// 로그인 안 함 → 로그인 · 승인된 팀 없이 승인 대기만 → 승인 대기 · 팀이 없음 → 가입 후 선택
// 서버 로그인 결과(NextStep)와 같은 순서 (ACTIVE → HOME, PENDING_APPROVAL → 승인 대기, 그 외 → ONBOARDING)
const RequireMember = () => {
  const isLoggedIn = useAuthStore((state) => Boolean(state.accessToken));
  const currentTeamId = useTeamStore((state) => state.currentTeamId);
  const { data: me, isError, refetch, isRefetching } = useMe();

  const member = useMemo(() => {
    if (!me) return null;
    const activeTeams = me.teams.filter((team) => team.status === 'ACTIVE');
    const team = pickCurrentTeam(activeTeams, currentTeamId);
    return team ? { me, activeTeams, team } : null;
  }, [me, currentTeamId]);

  if (!isLoggedIn) return <Navigate to="/login" replace />;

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

  if (!member) {
    const isPending = me.teams.some(
      (team) => team.status === 'PENDING_APPROVAL',
    );
    return (
      <Navigate to={isPending ? '/invite-pending' : '/onboarding'} replace />
    );
  }

  return (
    <MemberContext value={member}>
      <Outlet />
    </MemberContext>
  );
};

export default RequireMember;
