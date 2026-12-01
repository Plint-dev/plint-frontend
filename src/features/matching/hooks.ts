import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { matchingApi } from '@/features/matching/api';

import type { AdminListSearch } from '@/features/admin/types';
import type {
  ApplicantProfileRequest,
  ApplicantStage,
  ApplicationRequest,
  InterviewSlotRequest,
  JobPostCreateRequest,
  JobPostListParams,
  JobPostUpdateRequest,
  ProfileRequest,
  PostStatus,
  AdminReportSort,
} from '@/features/matching/types';

export const matchingKeys = {
  all: ['matching'] as const,
  teamPosts: (teamId: number) =>
    [...matchingKeys.all, 'teamPosts', teamId] as const,
  posts: () => [...matchingKeys.all, 'posts'] as const,
  postList: (params: JobPostListParams) =>
    [...matchingKeys.posts(), 'list', params] as const,
  post: (postId: number) =>
    [...matchingKeys.posts(), 'detail', postId] as const,
  profile: () => [...matchingKeys.all, 'profile'] as const,
  adminReports: (
    page: number,
    status: PostStatus | null,
    search: AdminListSearch,
    sort: AdminReportSort,
  ) =>
    [...matchingKeys.all, 'adminReports', page, status, search, sort] as const,
  applicantProfiles: () => [...matchingKeys.all, 'applicantProfiles'] as const,
  myApplications: () => [...matchingKeys.all, 'myApplications'] as const,
  applicants: (postId: number) =>
    [...matchingKeys.all, 'applicants', postId] as const,
  applicantList: (postId: number, status: ApplicantStage) =>
    [...matchingKeys.applicants(postId), status] as const,
  application: (applicationId: number) =>
    [...matchingKeys.all, 'application', applicationId] as const,
  interviewSlots: (applicationId: number) =>
    [...matchingKeys.all, 'interviewSlots', applicationId] as const,
};

// ---- 팀 쪽 (팀원 모집) ----

// MAT-02
export const useTeamPosts = (teamId: number) =>
  useQuery({
    queryKey: matchingKeys.teamPosts(teamId),
    queryFn: () => matchingApi.getTeamPosts(teamId),
  });

// 모집 공고 신고
export const useReportPost = () =>
  useMutation({
    mutationFn: (postId: number) =>
      matchingApi.reportPost(postId, { reason: null }),
  });

// MAT-04 (postId가 없으면 받지 않음: 새 공고 작성)
export const useJobPost = (postId: number | undefined) =>
  useQuery({
    queryKey: matchingKeys.post(postId ?? 0),
    queryFn: () => matchingApi.getPost(postId ?? 0),
    enabled: postId !== undefined,
  });

// MAT-01 · 05 · 06. 우리 팀 공고와 팀 찾기 목록 · 상세를 다시 받음
export const usePostMutations = (teamId: number) => {
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({
      queryKey: matchingKeys.teamPosts(teamId),
    });
    void queryClient.invalidateQueries({ queryKey: matchingKeys.posts() });
  };

  const createPost = useMutation({
    mutationFn: (body: JobPostCreateRequest) =>
      matchingApi.createPost(teamId, body),
    onSuccess: refresh,
  });
  const updatePost = useMutation({
    mutationFn: ({
      postId,
      body,
    }: {
      postId: number;
      body: JobPostUpdateRequest;
    }) => matchingApi.updatePost(postId, body),
    onSettled: refresh,
  });
  const deletePost = useMutation({
    mutationFn: matchingApi.deletePost,
    // 지운 공고 상세 · 지원자 목록은 다시 받지 않게 버림 (받으면 404)
    onSuccess: (_, postId) => {
      queryClient.removeQueries({ queryKey: matchingKeys.post(postId) });
      queryClient.removeQueries({ queryKey: matchingKeys.applicants(postId) });
    },
    onSettled: refresh,
  });

  return { createPost, updatePost, deletePost };
};

// MAT-14. 단계 탭을 옮기는 동안 이전 목록을 보여 줌
export const useApplicants = (
  postId: number | undefined,
  status: ApplicantStage,
) =>
  useQuery({
    queryKey: matchingKeys.applicantList(postId ?? 0, status),
    queryFn: () => matchingApi.getApplicants(postId ?? 0, status),
    enabled: postId !== undefined,
    placeholderData: keepPreviousData,
  });

// MAT-15 (팀 · 지원자 본인)
export const useApplication = (applicationId: number | undefined) =>
  useQuery({
    queryKey: matchingKeys.application(applicationId ?? 0),
    queryFn: () => matchingApi.getApplication(applicationId ?? 0),
    enabled: applicationId !== undefined,
  });

// MAT-16 · 17 · 18. 지원자 목록 · 지원서 · 우리 팀 공고(단계별 수)를 다시 받음
export const useApplicantMutations = (teamId: number, postId: number) => {
  const queryClient = useQueryClient();
  const refresh = (applicationId: number) => {
    void queryClient.invalidateQueries({
      queryKey: matchingKeys.applicants(postId),
    });
    void queryClient.invalidateQueries({
      queryKey: matchingKeys.application(applicationId),
    });
    void queryClient.invalidateQueries({
      queryKey: matchingKeys.teamPosts(teamId),
    });
  };

  const changeStage = useMutation({
    mutationFn: ({
      applicationId,
      status,
    }: {
      applicationId: number;
      status: ApplicantStage;
    }) => matchingApi.changeStage(applicationId, status),
    onSettled: (_, __, { applicationId }) => refresh(applicationId),
  });
  const addNote = useMutation({
    mutationFn: ({
      applicationId,
      body,
    }: {
      applicationId: number;
      body: string;
    }) => matchingApi.addNote(applicationId, body),
    onSuccess: (_, { applicationId }) =>
      queryClient.invalidateQueries({
        queryKey: matchingKeys.application(applicationId),
      }),
  });
  const openInterviewSlots = useMutation({
    mutationFn: ({
      applicationId,
      body,
    }: {
      applicationId: number;
      body: InterviewSlotRequest;
    }) => matchingApi.openInterviewSlots(applicationId, body),
    onSuccess: (_, { applicationId }) => refresh(applicationId),
  });

  return { changeStage, addNote, openInterviewSlots };
};

// ---- 지원자 쪽 (팀 찾기) ----

// MAT-07
export const useProfile = () =>
  useQuery({
    queryKey: matchingKeys.profile(),
    queryFn: matchingApi.getProfile,
  });

// MAT-08. 프로필이 바뀌면 맞는 정도가 달라져 공고도 다시 받음
export const useSaveProfile = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (body: ProfileRequest) => matchingApi.saveProfile(body),
    onSuccess: async () => {
      void queryClient.invalidateQueries({ queryKey: matchingKeys.posts() });
      // 기본 지원용 프로필을 바꾸는 것이라 마이페이지 목록도 다시 받음
      void queryClient.invalidateQueries({
        queryKey: matchingKeys.applicantProfiles(),
      });
      await queryClient.invalidateQueries({
        queryKey: matchingKeys.profile(),
      });
    },
  });
};

// MAT-21
export const useApplicantProfiles = () =>
  useQuery({
    queryKey: matchingKeys.applicantProfiles(),
    queryFn: matchingApi.getApplicantProfiles,
  });

// MAT-22 ~ 25. 기본 프로필이 바뀌면 MAT-07 프로필 · 공고 맞는 정도도 달라져 함께 다시 받음
export const useApplicantProfileActions = () => {
  const queryClient = useQueryClient();
  const refresh = async () => {
    void queryClient.invalidateQueries({ queryKey: matchingKeys.posts() });
    void queryClient.invalidateQueries({ queryKey: matchingKeys.profile() });
    await queryClient.invalidateQueries({
      queryKey: matchingKeys.applicantProfiles(),
    });
  };
  const create = useMutation({
    mutationFn: (body: ApplicantProfileRequest) =>
      matchingApi.createApplicantProfile(body),
    onSuccess: refresh,
  });
  const update = useMutation({
    mutationFn: ({
      profileId,
      body,
    }: {
      profileId: number;
      body: ApplicantProfileRequest;
    }) => matchingApi.updateApplicantProfile(profileId, body),
    onSuccess: refresh,
  });
  const remove = useMutation({
    mutationFn: matchingApi.deleteApplicantProfile,
    onSuccess: refresh,
  });
  const makeDefault = useMutation({
    mutationFn: matchingApi.makeDefaultApplicantProfile,
    onSuccess: refresh,
  });
  return { create, update, remove, makeDefault };
};

// MAT-03. 조건 · 페이지를 바꾸는 동안 이전 목록을 보여 줌
export const useJobPosts = (params: JobPostListParams) =>
  useQuery({
    queryKey: matchingKeys.postList(params),
    queryFn: () => matchingApi.getPosts(params),
    placeholderData: keepPreviousData,
  });

// MAT-13
export const useMyApplications = () =>
  useQuery({
    queryKey: matchingKeys.myApplications(),
    queryFn: matchingApi.getMyApplications,
  });

// MAT-11 · 12. 내 지원 현황과 공고(지원함 표시)를 다시 받음
export const useApplicationMutations = () => {
  const queryClient = useQueryClient();
  const refresh = () => {
    void queryClient.invalidateQueries({
      queryKey: matchingKeys.myApplications(),
    });
    void queryClient.invalidateQueries({ queryKey: matchingKeys.posts() });
  };

  const apply = useMutation({
    mutationFn: ({
      postId,
      body,
    }: {
      postId: number;
      body: ApplicationRequest;
    }) => matchingApi.apply(postId, body),
    onSuccess: refresh,
  });
  const cancel = useMutation({
    mutationFn: matchingApi.cancelApplication,
    onSettled: refresh,
  });

  return { apply, cancel };
};

// MAT-19
export const useInterviewSlots = (applicationId: number | undefined) =>
  useQuery({
    queryKey: matchingKeys.interviewSlots(applicationId ?? 0),
    queryFn: () => matchingApi.getInterviewSlots(applicationId ?? 0),
    enabled: applicationId !== undefined,
  });

// MAT-20. 끝나면(실패해도: 그새 지난 시간일 수 있음) 시간 · 지원 현황을 다시 받음
export const useSelectInterviewSlot = (applicationId: number) => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: matchingApi.selectInterviewSlot,
    onSettled: () => {
      void queryClient.invalidateQueries({
        queryKey: matchingKeys.interviewSlots(applicationId),
      });
      void queryClient.invalidateQueries({
        queryKey: matchingKeys.myApplications(),
      });
    },
  });
};

// 운영 콘솔 · 모집 공고 신고 목록
export const useAdminJobPostReports = (
  page: number,
  status: PostStatus | null,
  search: AdminListSearch,
  sort: AdminReportSort,
) =>
  useQuery({
    queryKey: matchingKeys.adminReports(page, status, search, sort),
    queryFn: () => matchingApi.getAdminReports(page, status, search, sort),
    placeholderData: keepPreviousData,
  });
