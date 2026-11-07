import { http } from '@/lib/axios';

import type { MyOpinionRequest } from '@/features/issue/types';

export const issueApi = {
  // ISS-08 나에게 온 의견 요청 조회 (안 쓴 것 먼저)
  getMyOpinionRequests: (projectId: number) =>
    http.get<MyOpinionRequest[]>('/me/opinion-requests', {
      params: { projectId },
    }),
};
