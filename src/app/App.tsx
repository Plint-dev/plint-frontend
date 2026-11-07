import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router/dom';

import AuthBootstrap from '@/app/AuthBootstrap';
import ForbiddenHandler from '@/app/ForbiddenHandler';
import router from '@/app/router';
import ToastProvider from '@/components/ui/ToastProvider';
import { setSessionExpiredHandler } from '@/lib/axios';
import { queryClient } from '@/lib/queryClient';

setSessionExpiredHandler(() => {
  queryClient.clear();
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
