import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { documentApi } from '@/features/document/api';
import { toVersionEdit } from '@/features/document/extraction';
import { teamKeys } from '@/features/team/hooks';
import { useAnalysisStore } from '@/store/analysisStore';
import { useTeamStore } from '@/store/teamStore';

import type { ExtractResult } from '@/components/document/ExtractReview';
import type { ReviewParams, VersionDetail } from '@/features/document/types';

// AI 작업 상태를 다시 부르는 간격 (서버 안내: 2~3초)
const AI_JOB_POLL_MS = 2500;

export const documentKeys = {
  all: ['document'] as const,
  version: (versionId: number) =>
    [...documentKeys.all, 'version', versionId] as const,
  versions: (projectId: number) =>
    [...documentKeys.all, 'versions', projectId] as const,
  review: (versionId: number, params: ReviewParams) =>
    [...documentKeys.all, 'review', versionId, params] as const,
  aiJob: (jobId: number) => [...documentKeys.all, 'aiJob', jobId] as const,
  // 모든 버전의 원문 검토 · 버전 상세 (팀 규칙 재검사처럼 충돌 표시가 바뀔 때)
  reviews: () => [...documentKeys.all, 'review'] as const,
  versionDetails: () => [...documentKeys.all, 'version'] as const,
};

// DOC-03
export const useVersions = (projectId: number | undefined) =>
  useQuery({
    queryKey: documentKeys.versions(projectId ?? 0),
    queryFn: () => documentApi.getVersions(projectId ?? 0),
    enabled: projectId !== undefined,
  });

// DOC-10. 분석이 끝난(READY) 버전만 부름. 같은 버전에서 필터를 바꾸는 동안만 이전 결과를 보여 줌
// (다른 버전의 글자 위치를 새 버전 글에 그리지 않게)
export const useReview = (
  versionId: number | null,
  params: ReviewParams,
  isReady: boolean,
) =>
  useQuery({
    queryKey: documentKeys.review(versionId ?? 0, params),
    queryFn: () => documentApi.getReview(versionId ?? 0, params),
    enabled: versionId !== null && isReady,
    placeholderData: (previous, previousQuery) =>
      previousQuery?.queryKey[2] === versionId ? previous : undefined,
  });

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

// DOC-04. 원본 PDF 링크가 10분짜리라 오래 두지 않음
export const useVersion = (versionId: number | null) =>
  useQuery({
    queryKey: documentKeys.version(versionId ?? 0),
    queryFn: () => documentApi.getVersion(versionId ?? 0),
    enabled: versionId !== null,
    staleTime: 0,
  });

// 원문의 최상위 섹션 제목만 (요구사항 섹션 필터). 원문 · PDF 링크는 안 쓰니 자주 다시 부르지 않음
const SECTIONS_STALE_MS = 5 * 60 * 1000;

export const useVersionSections = (versionId: number | null) =>
  useQuery({
    queryKey: documentKeys.version(versionId ?? 0),
    queryFn: () => documentApi.getVersion(versionId ?? 0),
    enabled: versionId !== null,
    staleTime: SECTIONS_STALE_MS,
    select: (detail) => detail.sections,
  });

// DOC-06 추출 확인 중 다시 올리기. 같은 버전의 원문 · 확인 항목이 바뀜
export const useReplaceFile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: documentApi.replaceFile,
    onSuccess: ({ versionId }) =>
      queryClient.removeQueries({ queryKey: documentKeys.version(versionId) }),
  });
};

interface StartAnalysisInput {
  projectId: number;
  versionId: number;
  // 추출 확인을 거쳤으면 그 결과 (바로 분석이면 없음)
  extractResult?: ExtractResult;
}

// 추출 확인 결과를 저장(DOC-05)한 뒤 AI 분석 시작(DOC-07). 받은 작업은 원문 검토에서 이어 봄
export const useStartAnalysis = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ versionId, extractResult }: StartAnalysisInput) => {
      const detail = queryClient.getQueryData<VersionDetail>(
        documentKeys.version(versionId),
      );
      const edit =
        detail && extractResult && toVersionEdit(detail, extractResult);
      if (edit) {
        await documentApi.editVersion(versionId, edit);
        // 분석 시작이 실패해 다시 누르면 저장된 원문 · 확인 상태 기준으로 다시 계산
        await queryClient.fetchQuery({
          queryKey: documentKeys.version(versionId),
          queryFn: () => documentApi.getVersion(versionId),
          staleTime: 0,
        });
      }
      return documentApi.analyze(versionId, Boolean(extractResult?.force));
    },
    onSuccess: ({ jobId }, { projectId, versionId }) => {
      useAnalysisStore.getState().setJob(projectId, { versionId, jobId });
      void queryClient.invalidateQueries({
        queryKey: documentKeys.version(versionId),
      });
    },
  });
};

// DOC-08. 끝나거나(DONE) 실패할(FAILED) 때까지 계속 불러옴
export const useAiJob = (jobId: number | undefined) =>
  useQuery({
    queryKey: documentKeys.aiJob(jobId ?? 0),
    queryFn: () => documentApi.getAiJob(jobId ?? 0),
    enabled: jobId !== undefined,
    // 끝났거나 불러오기에 실패하면 멈춤 (403 등이 2.5초마다 반복되지 않게)
    refetchInterval: (query) => {
      const status = query.state.data?.status;
      if (query.state.status === 'error') return false;
      return status === 'DONE' || status === 'FAILED' ? false : AI_JOB_POLL_MS;
    },
  });

// DOC-09 실패한 분석 다시 시도. 새 작업으로 바꿔 기억함
export const useRetryAnalysis = (projectId: number) =>
  useMutation({
    mutationFn: ({ jobId }: { jobId: number; versionId: number }) =>
      documentApi.retryAiJob(jobId),
    onSuccess: ({ jobId }, { versionId }) =>
      useAnalysisStore.getState().setJob(projectId, { versionId, jobId }),
  });
