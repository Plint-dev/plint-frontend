import { createBrowserRouter, Navigate } from 'react-router';

import OperatorGate from '@/app/OperatorGate';
import RequireMember from '@/app/RequireMember';
import RequireMenu from '@/app/RequireMenu';
import RequireOperator from '@/app/RequireOperator';
import AdminLayout from '@/components/admin/AdminLayout';
import PageLayout from '@/components/layout/PageLayout';
import AuthCallbackPage from '@/pages/auth/AuthCallbackPage';
import EmailVerifyPage from '@/pages/auth/EmailVerifyPage';
import InviteAcceptPage from '@/pages/auth/InviteAcceptPage';
import InviteWaitingPage from '@/pages/auth/InviteWaitingPage';
import LoginPage from '@/pages/auth/LoginPage';
import PasswordResetPage from '@/pages/auth/PasswordResetPage';
import SignupPage from '@/pages/auth/SignupPage';
import DocumentComparePage from '@/pages/document/DocumentComparePage';
import DocumentNewVersionPage from '@/pages/document/DocumentNewVersionPage';
import DocumentReviewPage from '@/pages/document/DocumentReviewPage';
import DocumentUploadPage from '@/pages/document/DocumentUploadPage';
import FigmaListPage from '@/pages/figma/FigmaListPage';
import FigmaViewPage from '@/pages/figma/FigmaViewPage';
import FeedbackPage from '@/pages/feedback/FeedbackPage';
import FeedbackUploadPage from '@/pages/feedback/FeedbackUploadPage';
import PublicFeedbackFormPage from '@/pages/feedback/PublicFeedbackFormPage';
import FindTeamLayout from '@/components/find-team/FindTeamLayout';
import AccountPage from '@/pages/account/AccountPage';
import ApplyPage from '@/pages/find-team/ApplyPage';
import FindTeamPage from '@/pages/find-team/FindTeamPage';
import FindTeamProfilePage from '@/pages/find-team/FindTeamProfilePage';
import InterviewPickPage from '@/pages/find-team/InterviewPickPage';
import MyApplicationsPage from '@/pages/find-team/MyApplicationsPage';
import TeamPostPage from '@/pages/find-team/TeamPostPage';
import HomePage from '@/pages/home/HomePage';
import IssueDetailPage from '@/pages/issue/IssueDetailPage';
import IssueListPage from '@/pages/issue/IssueListPage';
import MyPage from '@/pages/mypage/MyPage';
import ProjectManagePage from '@/pages/member/ProjectManagePage';
import TeamSettingPage from '@/pages/member/TeamSettingPage';
import NotFoundPage from '@/pages/NotFoundPage';
import OnboardingPage from '@/pages/onboarding/OnboardingPage';
import WelcomePage from '@/pages/onboarding/WelcomePage';
import InterviewSlotPage from '@/pages/recruit/InterviewSlotPage';
import RecruitPage from '@/pages/recruit/RecruitPage';
import RecruitPostDetailPage from '@/pages/recruit/RecruitPostDetailPage';
import RecruitPostPage from '@/pages/recruit/RecruitPostPage';
import RequirementListPage from '@/pages/requirement/RequirementListPage';
import SchedulePage from '@/pages/schedule/SchedulePage';
import TaskDetailPage from '@/pages/task/TaskDetailPage';
import TaskListPage from '@/pages/task/TaskListPage';
import TaskUpdatePage from '@/pages/task/TaskUpdatePage';
import AdminJobPostReportListPage from '@/pages/admin/AdminJobPostReportListPage';
import AdminNoticeEditPage from '@/pages/admin/AdminNoticeEditPage';
import AdminNoticeListPage from '@/pages/admin/AdminNoticeListPage';
import AdminNoticeNewPage from '@/pages/admin/AdminNoticeNewPage';
import AdminServiceFeedbackListPage from '@/pages/admin/AdminServiceFeedbackListPage';
import { canUploadDocument, isPlanner } from '@/lib/permission';
import { teamSettingPath } from '@/components/layout/menu';
import { MENU } from '@/types/code';
import ScrollReset from '@/app/ScrollReset';

// 화면 번호는 Figma '와이어프레임_세부 화면' 기준
const router = createBrowserRouter([
  // 다른 화면으로 가면 맨 위부터
  {
    element: <ScrollReset />,
    children: [
      // 운영자 계정은 운영 콘솔 밖 화면에 오면 공지 목록으로
      {
        element: <OperatorGate />,
        children: [
          // 01 로그인 · 가입 · 초대
          { path: '/login', element: <LoginPage /> },
          { path: '/password/reset', element: <PasswordResetPage /> },
          { path: '/signup', element: <SignupPage /> },
          { path: '/signup/verify', element: <EmailVerifyPage /> },
          { path: '/invite/:inviteCode', element: <InviteAcceptPage /> },
          // 공개 피드백 폼 (로그인 없이, 서버가 만든 링크 /f/{slug})
          { path: '/f/:slug', element: <PublicFeedbackFormPage /> },
          { path: '/invite-waiting', element: <InviteWaitingPage /> },
          { path: '/auth/callback', element: <AuthCallbackPage /> },

          // 16 가입 후 선택
          { path: '/onboarding', element: <OnboardingPage /> },

          // 로그인 후 화면: 사이드바 + 상단 바. 승인된 팀이 있어야 들어옴
          // 메뉴 화면은 내 메뉴(GET /me)에 있어야 들어옴
          {
            element: <RequireMember />,
            children: [
              {
                element: <PageLayout />,
                children: [
                  // 02 홈 (홈 메뉴가 없는 직무는 볼 수 있는 첫 메뉴로) · 19 합류 첫 화면
                  {
                    element: <RequireMenu menu={MENU.HOME} />,
                    children: [{ path: '/', element: <HomePage /> }],
                  },
                  { path: '/welcome', element: <WelcomePage /> },
                  // 20 마이페이지 (메뉴 권한과 상관없이 모두)
                  { path: '/mypage', element: <MyPage /> },

                  // 03 ~ 07 기획서
                  {
                    element: <RequireMenu menu={MENU.DOCUMENT} />,
                    children: [
                      {
                        path: '/documents/review',
                        element: <DocumentReviewPage />,
                      },
                      // 버전 비교는 기획만 (사이드바와 같은 기준)
                      {
                        element: <RequireMenu allow={isPlanner} />,
                        children: [
                          {
                            path: '/documents/compare',
                            element: <DocumentComparePage />,
                          },
                        ],
                      },
                      // 기획서 올리기 · 새 버전 올리기는 관리자 + 기획
                      {
                        element: <RequireMenu allow={canUploadDocument} />,
                        children: [
                          {
                            path: '/documents/upload',
                            element: <DocumentUploadPage />,
                          },
                          {
                            path: '/documents/new-version',
                            element: <DocumentNewVersionPage />,
                          },
                        ],
                      },
                    ],
                  },

                  // 08 요구사항
                  {
                    element: <RequireMenu menu={MENU.REQUIREMENT} />,
                    children: [
                      {
                        path: '/requirements',
                        element: <RequirementListPage />,
                      },
                    ],
                  },

                  // Figma 링크 모아 보기 (메뉴 권한과 상관없이 모두)
                  { path: '/figma', element: <FigmaListPage /> },
                  { path: '/figma/:figmaLinkId', element: <FigmaViewPage /> },

                  // 09 이슈 · 결정
                  {
                    element: <RequireMenu menu={MENU.ISSUE} />,
                    children: [
                      { path: '/issues', element: <IssueListPage /> },
                      {
                        path: '/issues/:issueId',
                        element: <IssueDetailPage />,
                      },
                    ],
                  },

                  // 10 · 11 태스크 (10j ~ 10l 갱신안)
                  {
                    element: <RequireMenu menu={MENU.TASK} />,
                    children: [
                      { path: '/tasks', element: <TaskListPage /> },
                      { path: '/tasks/updates', element: <TaskUpdatePage /> },
                      { path: '/tasks/:taskId', element: <TaskDetailPage /> },
                    ],
                  },

                  // 12 일정 · 13 사용자 피드백 · 14 팀 규칙
                  {
                    element: <RequireMenu menu={MENU.SCHEDULE} />,
                    children: [
                      { path: '/schedule', element: <SchedulePage /> },
                    ],
                  },
                  {
                    element: <RequireMenu menu={MENU.FEEDBACK} />,
                    children: [
                      { path: '/feedback', element: <FeedbackPage /> },
                      {
                        path: '/feedback/upload',
                        element: <FeedbackUploadPage />,
                      },
                    ],
                  },
                  // 15 프로젝트 관리 (관리자. 추가 · 숨김 · 삭제는 화면 안에서 관리자 + 기획만)
                  {
                    element: <RequireMenu isAdminOnly />,
                    children: [
                      { path: '/projects', element: <ProjectManagePage /> },
                    ],
                  },

                  // 14 팀 규칙 · 15 멤버 · 역할 · 팀 설정 (한 화면의 탭. 볼 수 있는 탭이 하나라도 있으면. 팀 정보 · 팀 해체는 대표 관리자)
                  {
                    element: <RequireMenu isTeamSetting />,
                    children: [
                      { path: '/settings', element: <TeamSettingPage /> },
                    ],
                  },
                  // 예전 주소 · 북마크는 팀 설정의 해당 탭으로
                  {
                    path: '/team-rules',
                    element: <Navigate to={teamSettingPath('RULE')} replace />,
                  },
                  {
                    path: '/members',
                    element: (
                      <Navigate to={teamSettingPath('MEMBER')} replace />
                    ),
                  },

                  // 17 팀원 모집 (대표 관리자만)
                  {
                    element: <RequireMenu isOwnerOnly />,
                    children: [
                      { path: '/recruit', element: <RecruitPage /> },
                      { path: '/recruit/new', element: <RecruitPostPage /> },
                      {
                        path: '/recruit/posts/:postId',
                        element: <RecruitPostDetailPage />,
                      },
                      {
                        path: '/recruit/interview/:applicantId',
                        element: <InterviewSlotPage />,
                      },
                    ],
                  },
                ],
              },
            ],
          },

          // 18 팀 찾기 (팀 없이 들어오는 화면)
          {
            element: <FindTeamLayout />,
            children: [
              { path: '/find-team', element: <FindTeamPage /> },
              { path: '/find-team/profile', element: <FindTeamProfilePage /> },
              // 팀이 없는 사람의 계정 관리 (TC-23)
              { path: '/account', element: <AccountPage /> },
              { path: '/find-team/posts/:postId', element: <TeamPostPage /> },
              {
                path: '/find-team/posts/:postId/apply',
                element: <ApplyPage />,
              },
              {
                path: '/find-team/applications',
                element: <MyApplicationsPage />,
              },
              {
                path: '/find-team/applications/:applicationId/interview',
                element: <InterviewPickPage />,
              },
            ],
          },

          // A 운영 콘솔 (Plint 운영자만, 팀과 상관없음). 운영자가 아니면 없는 화면처럼
          {
            element: <RequireOperator />,
            children: [
              {
                element: <AdminLayout />,
                children: [
                  {
                    path: '/admin',
                    element: <Navigate to="/admin/notices" replace />,
                  },
                  { path: '/admin/notices', element: <AdminNoticeListPage /> },
                  {
                    path: '/admin/service-feedbacks',
                    element: <AdminServiceFeedbackListPage />,
                  },
                  {
                    path: '/admin/job-post-reports',
                    element: <AdminJobPostReportListPage />,
                  },
                  // 신고 목록에서 연 공고 (운영자는 팀 찾기 화면에 못 가서 운영 콘솔 안에서 봄)
                  {
                    path: '/admin/job-posts/:postId',
                    element: (
                      <div className="px-8 py-10">
                        <TeamPostPage isAdminView />
                      </div>
                    ),
                  },
                  {
                    path: '/admin/notices/new',
                    element: <AdminNoticeNewPage />,
                  },
                  {
                    path: '/admin/notices/:noticeId/edit',
                    element: <AdminNoticeEditPage />,
                  },
                ],
              },
            ],
          },

          { path: '*', element: <NotFoundPage /> },
        ],
      },
    ],
  },
]);

export default router;
