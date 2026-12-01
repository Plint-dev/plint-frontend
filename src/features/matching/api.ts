import { http } from '@/lib/axios';

import type { AdminListSearch } from '@/features/admin/types';
import type {
  AdminJobPostReportListResponse,
  ApplicantListResponse,
  ApplicantProfile,
  ApplicantProfileRequest,
  ApplicantStage,
  ApplicationDetail,
  ApplicationRequest,
  ApplicationStatusResponse,
  InterviewSelectResponse,
  InterviewSlotCreateResponse,
  InterviewSlotListResponse,
  InterviewSlotRequest,
  JobPostCreateRequest,
  JobPostDetail,
  JobPostListParams,
  JobPostListResponse,
  JobPostReportRequest,
  JobPostReportResponse,
  JobPostStatusResponse,
  JobPostUpdateRequest,
  MyApplication,
  Profile,
  ProfileRequest,
  StageResponse,
  TeamJobPost,
  PostStatus,
  AdminReportSort,
} from '@/features/matching/types';

export const matchingApi = {
  // MAT-01 모집 공고 작성 (대표 관리자)
  createPost: (teamId: number, body: JobPostCreateRequest) =>
    http.post<JobPostStatusResponse>(`/teams/${teamId}/job-posts`, body),
  // MAT-02 우리 팀 공고 조회
  getTeamPosts: (teamId: number) =>
    http.get<TeamJobPost[]>(`/teams/${teamId}/job-posts`),
  // MAT-03 모집 공고 목록 조회 (역할 · 기술은 같은 이름으로 반복)
  getPosts: (params: JobPostListParams) =>
    http.get<JobPostListResponse>('/job-posts', {
      params,
      paramsSerializer: { indexes: null },
    }),
  // MAT-04 모집 공고 상세 조회
  getPost: (postId: number) => http.get<JobPostDetail>(`/job-posts/${postId}`),
  // MAT-05 모집 공고 수정 · 마감 (보낸 칸만)
  updatePost: (postId: number, body: JobPostUpdateRequest) =>
    http.patch<JobPostStatusResponse>(`/job-posts/${postId}`, body),
  // MAT-06 모집 공고 삭제
  deletePost: (postId: number) => http.delete(`/job-posts/${postId}`),
  // MAT-07 팀 찾기 프로필 조회
  getProfile: () => http.get<Profile>('/me/profile'),
  // MAT-08 팀 찾기 프로필 저장 (통째로)
  saveProfile: (body: ProfileRequest) => http.put('/me/profile', body),
  // MAT-09 프로필 GitHub 연결 시작 (redirect: 연결 뒤 돌아올 프론트 경로, MAT-10 콜백이 보냄)
  authorizeGithub: (redirect: string) =>
    http.get<{ authorizeUrl: string }>('/me/profile/github/authorize', {
      params: { redirect },
    }),
  // MAT-21 지원용 프로필 목록 (기본 먼저, 그다음 최근에 고친 순)
  getApplicantProfiles: () => http.get<ApplicantProfile[]>('/me/profiles'),
  // MAT-22 지원용 프로필 추가 (5개까지, 첫 프로필이면 기본)
  createApplicantProfile: (body: ApplicantProfileRequest) =>
    http.post<ApplicantProfile>('/me/profiles', body),
  // MAT-23 지원용 프로필 수정 (통째로)
  updateApplicantProfile: (profileId: number, body: ApplicantProfileRequest) =>
    http.put<ApplicantProfile>(`/me/profiles/${profileId}`, body),
  // MAT-24 지원용 프로필 삭제 (기본을 지우면 최근에 고친 것이 기본)
  deleteApplicantProfile: (profileId: number) =>
    http.delete<null>(`/me/profiles/${profileId}`),
  // MAT-25 기본 지원용 프로필 지정
  makeDefaultApplicantProfile: (profileId: number) =>
    http.put<ApplicantProfile>(`/me/profiles/${profileId}/default`),
  // MAT-11 지원하기 · 임시 저장
  apply: (postId: number, body: ApplicationRequest) =>
    http.post<ApplicationStatusResponse>(
      `/job-posts/${postId}/applications`,
      body,
    ),
  // MAT-12 지원 취소
  cancelApplication: (applicationId: number) =>
    http.delete(`/applications/${applicationId}`),
  // MAT-13 내 지원 현황
  getMyApplications: () => http.get<MyApplication[]>('/me/applications'),
  // MAT-14 지원자 목록 (단계 탭)
  getApplicants: (postId: number, status: ApplicantStage) =>
    http.get<ApplicantListResponse>(`/job-posts/${postId}/applications`, {
      params: { status },
    }),
  // MAT-15 지원서 상세
  getApplication: (applicationId: number) =>
    http.get<ApplicationDetail>(`/applications/${applicationId}`),
  // MAT-16 지원 단계 변경 (대표 관리자, 한 단계씩)
  changeStage: (applicationId: number, status: ApplicantStage) =>
    http.patch<StageResponse>(`/applications/${applicationId}/status`, {
      status,
    }),
  // MAT-17 지원자 메모 남기기
  addNote: (applicationId: number, body: string) =>
    http.post<{ noteId: number }>(`/applications/${applicationId}/notes`, {
      body,
    }),
  // MAT-18 면접 시간 열기
  openInterviewSlots: (applicationId: number, body: InterviewSlotRequest) =>
    http.post<InterviewSlotCreateResponse>(
      `/applications/${applicationId}/interview-slots`,
      body,
    ),
  // MAT-19 고를 수 있는 면접 시간 조회 (지원자 본인)
  getInterviewSlots: (applicationId: number) =>
    http.get<InterviewSlotListResponse>(
      `/applications/${applicationId}/interview-slots`,
    ),
  // MAT-20 면접 시간 고르기
  selectInterviewSlot: (slotId: number) =>
    http.post<InterviewSelectResponse>(`/interview-slots/${slotId}/select`),
  // 모집 공고 신고 (사유는 없으면 null)
  reportPost: (postId: number, body: JobPostReportRequest) =>
    http.post<JobPostReportResponse>(`/job-posts/${postId}/reports`, body),
  // 운영 콘솔 · 신고 목록 (Plint 운영자만, 최신순 20개씩)
  // 검색: keyword는 공고 제목 · 팀 이름 · 신고자 이메일 일부, from · to는 신고 날짜
  getAdminReports: (
    page: number,
    status: PostStatus | null,
    search: AdminListSearch,
    sort: AdminReportSort,
  ) =>
    http.get<AdminJobPostReportListResponse>('/admin/job-post-reports', {
      params: {
        page,
        size: 20,
        sort,
        status: status ?? undefined,
        keyword: search.keyword || undefined,
        from: search.from || undefined,
        to: search.to || undefined,
      },
    }),
};
