import { http } from '@/lib/axios';

import type {
  ProjectCreateRequest,
  ProjectCreateResponse,
} from '@/features/document/types';

export const documentApi = {
  // DOC-01 프로젝트 만들기 · 첫 기획서 올리기 (글자 추출까지 끝나고 응답)
  createProject: ({ teamId, name, file, text }: ProjectCreateRequest) => {
    const form = new FormData();
    form.append('name', name);
    if (file) form.append('file', file);
    if (text !== undefined) form.append('text', text);
    return http.post<ProjectCreateResponse>(`/teams/${teamId}/projects`, form);
  },
};
