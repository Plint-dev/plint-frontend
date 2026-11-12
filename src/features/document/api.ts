import { http } from '@/lib/axios';

import type {
  AiJob,
  AnalyzeResponse,
  CompareParams,
  CompareResponse,
  MatchAcceptAiResponse,
  MatchChoice,
  MatchChoiceResponse,
  MatchCompleteResponse,
  ProjectCreateRequest,
  ProjectCreateResponse,
  ReviewParams,
  ReviewResponse,
  VersionDetail,
  VersionEditRequest,
  VersionEditResponse,
  VersionFileRequest,
  VersionFileResponse,
  VersionMatchesResponse,
  VersionSummary,
  VersionUploadRequest,
  VersionUploadResponse,
} from '@/features/document/types';

// file(PDF) 또는 붙여넣은 글 중 하나를 form-data로
const toUploadForm = ({ file, text }: { file?: File; text?: string }) => {
  const form = new FormData();
  if (file) form.append('file', file);
  if (text !== undefined) form.append('text', text);
  return form;
};

export const documentApi = {
  // DOC-01 프로젝트 만들기 · 첫 기획서 올리기 (글자 추출까지 끝나고 응답)
  createProject: ({ teamId, name, file, text }: ProjectCreateRequest) => {
    const form = toUploadForm({ file, text });
    form.append('name', name);
    return http.post<ProjectCreateResponse>(`/teams/${teamId}/projects`, form);
  },
  // DOC-02 새 버전 올리기 (글자 추출까지 끝나고 응답)
  uploadVersion: ({ projectId, ...upload }: VersionUploadRequest) =>
    http.post<VersionUploadResponse>(
      `/projects/${projectId}/versions`,
      toUploadForm(upload),
    ),
  // DOC-03 버전 목록
  getVersions: (projectId: number) =>
    http.get<VersionSummary[]>(`/projects/${projectId}/versions`),
  // DOC-04 버전 원문 · 추출 확인 항목
  getVersion: (versionId: number) =>
    http.get<VersionDetail>(`/versions/${versionId}`),
  // DOC-10 원문 검토 (분석이 끝난 버전만)
  getReview: (versionId: number, params: ReviewParams) =>
    http.get<ReviewResponse>(`/versions/${versionId}/review`, { params }),
  // DOC-05 추출 확인 · 원문 수정
  editVersion: (versionId: number, request: VersionEditRequest) =>
    http.patch<VersionEditResponse>(`/versions/${versionId}`, request),
  // DOC-06 추출 확인 중 파일 다시 올리기 (분석 시작 전만)
  replaceFile: ({ versionId, ...upload }: VersionFileRequest) =>
    http.put<VersionFileResponse>(
      `/versions/${versionId}/file`,
      toUploadForm(upload),
    ),
  // DOC-07 AI 분석 시작. force: 추출 확인 항목이 남아도 시작
  analyze: (versionId: number, force: boolean) =>
    http.post<AnalyzeResponse>(`/versions/${versionId}/analyze`, { force }),
  // DOC-08 AI 작업 상태
  getAiJob: (jobId: number) => http.get<AiJob>(`/ai-jobs/${jobId}`),
  // DOC-09 실패한 AI 작업 다시 시도 (새 jobId)
  retryAiJob: (jobId: number) =>
    http.post<AnalyzeResponse>(`/ai-jobs/${jobId}/retry`),
  // DOC-11 새 버전 확인 항목 (사람이 확인할 짝만)
  getMatches: (versionId: number) =>
    http.get<VersionMatchesResponse>(`/versions/${versionId}/matches`),
  // DOC-12 매칭 확인. 확인을 마치기 전에는 다시 고를 수 있음
  chooseMatch: (matchId: number, finalChoice: MatchChoice) =>
    http.patch<MatchChoiceResponse>(`/version-matches/${matchId}`, {
      finalChoice,
    }),
  // DOC-16 남은 확인 항목을 AI 추천대로 한 번에 확인. 확인 마치기는 하지 않음
  acceptAiMatches: (versionId: number) =>
    http.post<MatchAcceptAiResponse>(
      `/versions/${versionId}/matches/accept-ai`,
    ),
  // DOC-14 버전 비교. 화면에서 종류를 거르고 '더 보기'로 펼치므로 모든 줄을 한 번에 받음
  compare: (projectId: number, { from, to }: CompareParams) =>
    http.get<CompareResponse>(`/projects/${projectId}/compare`, {
      params: { from, to, all: true },
    }),
  // DOC-13 새 버전 확인 완료. 요구사항 번호를 확정하고 재검사 시작
  completeMatches: (versionId: number) =>
    http.post<MatchCompleteResponse>(`/versions/${versionId}/matches/complete`),
};
