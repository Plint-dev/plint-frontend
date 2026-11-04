import { useEffect } from 'react';

import useToast from '@/components/ui/useToast';
import { useGoogleAuthorize } from '@/features/auth/hooks';
import { inviteTokenStorage } from '@/features/auth/session';
import { getErrorMessage } from '@/lib/apiError';

// Google 로그인이 끝나면 서버가 이 화면으로 보냄 (?next=… · 초대면 &inviteToken=…)
export const GOOGLE_CALLBACK_PATH = '/auth/callback';

const GOOGLE_AUTHORIZE_ERRORS = {
  INVITE_410_EXPIRED:
    '만료된 초대 링크예요. 팀 대표에게 다시 보내 달라고 해 주세요.',
  INVITE_404_NOT_FOUND: '잘못된 초대 링크예요.',
};

// Google 버튼: 로그인 주소를 받아(AUTH-05) 그 주소로 전체 이동 (팝업 X)
// 받은 주소는 10분 안에 한 번만 쓸 수 있어서 누를 때마다 새로 받음
const useGoogleLogin = () => {
  const { showToast } = useToast();
  const authorize = useGoogleAuthorize();
  const { reset } = authorize;

  // Google 화면에서 뒤로 가기로 돌아오면 브라우저가 이전 상태 그대로 복원(bfcache)해서
  // 버튼이 로딩으로 남음 → 복원된 페이지면 상태를 초기화해 다시 누를 수 있게
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) reset();
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, [reset]);

  const start = () => {
    const inviteToken = inviteTokenStorage.get() ?? undefined;
    authorize.mutate(
      { redirect: GOOGLE_CALLBACK_PATH, inviteToken },
      {
        onSuccess: ({ authorizeUrl }) => {
          window.location.href = authorizeUrl;
        },
        onError: (error) =>
          showToast({
            type: 'error',
            message: getErrorMessage(error, GOOGLE_AUTHORIZE_ERRORS),
          }),
      },
    );
  };

  // 이동하는 동안에도 버튼을 막아 둠
  return { start, isPending: authorize.isPending || authorize.isSuccess };
};

export default useGoogleLogin;
