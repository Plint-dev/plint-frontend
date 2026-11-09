import { useMutation, useQueryClient } from '@tanstack/react-query';

import { documentApi } from '@/features/document/api';
import { teamKeys } from '@/features/team/hooks';
import { useTeamStore } from '@/store/teamStore';

// 만든 프로젝트를 상단 바에서 고르고, 프로젝트 목록 · 홈을 새로 불러옴
export const useCreateProject = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: documentApi.createProject,
    onSuccess: ({ projectId }, { teamId }) => {
      useTeamStore.getState().setCurrentProjectId(projectId);
      void queryClient.invalidateQueries({
        queryKey: teamKeys.projects(teamId),
      });
    },
  });
};
