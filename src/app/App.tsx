import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router/dom';

import AuthBootstrap from '@/app/AuthBootstrap';
import ForbiddenHandler from '@/app/ForbiddenHandler';
import router from '@/app/router';
import ToastProvider from '@/components/ui/ToastProvider';
import { setSessionExpiredHandler } from '@/lib/axios';
import { queryClient } from '@/lib/queryClient';
import { useAnalysisStore } from '@/store/analysisStore';
import { useRuleRecheckStore } from '@/store/ruleRecheckStore';
import { useTeamStore } from '@/store/teamStore';

// 세션이 끝나면 다음에 다른 계정(Google 포함)으로 로그인할 수 있어 고른 팀도 비움
setSessionExpiredHandler(() => {
  queryClient.clear();
  useTeamStore.getState().clearCurrentTeam();
  useAnalysisStore.getState().clearAll();
  useRuleRecheckStore.getState().clear();
  void router.navigate('/login', { replace: true });
});

const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <ForbiddenHandler />
        <AuthBootstrap>
          <RouterProvider router={router} />
        </AuthBootstrap>
      </ToastProvider>
    </QueryClientProvider>
  );
};

export default App;
