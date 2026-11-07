import { useQuery } from '@tanstack/react-query';

import { issueApi } from '@/features/issue/api';

export const issueKeys = {
  all: ['issue'] as const,
  myOpinionRequests: (projectId: number) =>
    [...issueKeys.all, 'myOpinionRequests', projectId] as const,
};

export const useMyOpinionRequests = (projectId: number | undefined) =>
  useQuery({
    queryKey: issueKeys.myOpinionRequests(projectId ?? 0),
    queryFn: () => issueApi.getMyOpinionRequests(projectId ?? 0),
    enabled: projectId !== undefined,
  });
