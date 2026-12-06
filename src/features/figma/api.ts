import { http } from '@/lib/axios';

import type {
  FigmaLink,
  FigmaLinkIdResponse,
  FigmaLinkListParams,
  FigmaLinkListResponse,
  FigmaLinkRequest,
  FigmaPreviewResponse,
} from '@/features/figma/types';

export const figmaApi = {
  // FIG-01 Figma 링크 확인
  preview: (projectId: number, url: string) =>
    http.post<FigmaPreviewResponse>(
      `/projects/${projectId}/figma-links/preview`,
      {
        url,
      },
    ),
  // FIG-02 Figma 링크 목록
  getLinks: (projectId: number, params: FigmaLinkListParams) =>
    http.get<FigmaLinkListResponse>(`/projects/${projectId}/figma-links`, {
      params,
    }),
  // FIG-03 Figma 링크 보기
  getLink: (figmaLinkId: number) =>
    http.get<FigmaLink>(`/figma-links/${figmaLinkId}`),
  // FIG-04 Figma 링크 추가
  createLink: (projectId: number, body: FigmaLinkRequest) =>
    http.post<FigmaLinkIdResponse>(`/projects/${projectId}/figma-links`, body),
  // FIG-05 Figma 링크 이름 바꾸기 (추가한 사람 · 관리자)
  renameLink: (figmaLinkId: number, name: string) =>
    http.patch<FigmaLinkIdResponse>(`/figma-links/${figmaLinkId}`, { name }),
  // FIG-06 Figma 링크 삭제 (추가한 사람 · 관리자)
  deleteLink: (figmaLinkId: number) =>
    http.delete(`/figma-links/${figmaLinkId}`),
};
