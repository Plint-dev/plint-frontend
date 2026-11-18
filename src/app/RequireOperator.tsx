import { Navigate, Outlet } from 'react-router';

import AuthCard from '@/components/auth/AuthCard';
import Button from '@/components/ui/Button';
import { useMe } from '@/features/auth/hooks';
import { MOCK_IS_OPERATOR } from '@/mocks/admin';
import NotFoundPage from '@/pages/NotFoundPage';
import { useAuthStore } from '@/store/authStore';

// 운영 콘솔(/admin) 가드. 로그인 안 함 → 로그인 · 운영자가 아님 → 없는 화면(404)처럼
// 운영자가 아닌 사람에게 콘솔이 있다는 것도 알리지 않음
const RequireOperator = () => {
  const isLoggedIn = useAuthStore((state) => Boolean(state.accessToken));
  const { data: me, isError, refetch, isRefetching } = useMe();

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

  // TODO: 운영자 API 연결 후 목 값(MOCK_IS_OPERATOR) 없이 me.operator만
  const isOperator = me.operator ?? MOCK_IS_OPERATOR;
  if (!isOperator) return <NotFoundPage />;

  return <Outlet />;
};

export default RequireOperator;
