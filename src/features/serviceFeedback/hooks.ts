import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { serviceFeedbackApi } from '@/features/serviceFeedback/api';

export const serviceFeedbackKeys = {
  all: ['serviceFeedback'] as const,
  mine: () => [...serviceFeedbackKeys.all, 'mine'] as const,
  adminList: (page: number) =>
    [...serviceFeedbackKeys.all, 'admin', page] as const,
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
export const useAdminServiceFeedbacks = (page: number) =>
  useQuery({
    queryKey: serviceFeedbackKeys.adminList(page),
    queryFn: () => serviceFeedbackApi.getAll(page),
    placeholderData: keepPreviousData,
  });
