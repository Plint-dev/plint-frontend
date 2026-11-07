import { useEffect } from 'react';

import useToast from '@/components/ui/useToast';
import { authKeys } from '@/features/auth/hooks';
import { queryClient, setForbiddenHandler } from '@/lib/queryClient';

// 권한이 없다는 응답을 받으면 알리고 내 정보를 다시 불러옴
// 그사이 직무 · 관리자가 바뀌었으면 메뉴가 갱신되고, 볼 수 없는 화면이면 라우트 가드가 홈으로 보냄
const ForbiddenHandler = () => {
  const { showToast } = useToast();

  useEffect(() => {
    setForbiddenHandler(() => {
      showToast({ type: 'error', message: '이 작업을 할 권한이 없어요.' });
      void queryClient.invalidateQueries({ queryKey: authKeys.me() });
    });
    return () => setForbiddenHandler(() => {});
  }, [showToast]);

  return null;
};

export default ForbiddenHandler;
