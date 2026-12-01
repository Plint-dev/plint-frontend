import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { serviceFeedbackApi } from '@/features/serviceFeedback/api';

import type { AdminListSearch } from '@/features/admin/types';
import type {
  ServiceFeedbackKind,
  ServiceFeedbackSort,
} from '@/features/serviceFeedback/types';

export const serviceFeedbackKeys = {
  all: ['serviceFeedback'] as const,
  mine: () => [...serviceFeedbackKeys.all, 'mine'] as const,
  adminList: (
    page: number,
    kind: ServiceFeedbackKind | null,
    sort: ServiceFeedbackSort,
    search: AdminListSearch,
  ) => [...serviceFeedbackKeys.all, 'admin', page, kind, sort, search] as const,
};

export const useMyServiceFeedbacks = () =>
  useQuery({
    queryKey: serviceFeedbackKeys.mine(),
    queryFn: serviceFeedbackApi.getMine,
  });

export const useSendServiceFeedback = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: serviceFeedbackApi.create,
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: serviceFeedbackKeys.all }),
  });
};

// 쪽을 넘겨도 받는 동안 앞 쪽을 그대로 보여 줌
export const useAdminServiceFeedbacks = (
  page: number,
  kind: ServiceFeedbackKind | null,
  sort: ServiceFeedbackSort,
  search: AdminListSearch,
) =>
  useQuery({
    queryKey: serviceFeedbackKeys.adminList(page, kind, sort, search),
    queryFn: () => serviceFeedbackApi.getAll(page, kind, sort, search),
    placeholderData: keepPreviousData,
  });
