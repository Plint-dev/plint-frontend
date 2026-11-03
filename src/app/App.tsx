import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router/dom';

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
        <RouterProvider router={router} />
      </ToastProvider>
    </QueryClientProvider>
  );
};

export default App;
