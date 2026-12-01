import { teamSettingPath } from '@/components/layout/menu';

import type { NotificationLink } from '@/features/notification/types';

export interface NotificationTarget {
  path: string;
  // 원문 검토처럼 화면이 location.state로 대상을 받는 경우
  state?: Record<string, unknown>;
}

// 알림 링크(screen + 대상 id) → 이동할 화면
export const toNotificationTarget = (
  link: NotificationLink,
): NotificationTarget => {
  switch (link.screen) {
    case 'DOCUMENT':
    case 'VERSION_CHECK':
      return {
        path: '/documents/review',
        state:
          link.versionId === undefined
            ? undefined
            : { versionId: String(link.versionId) },
      };
    case 'ISSUE':
      return {
        path:
          link.issueId === undefined ? '/issues' : `/issues/${link.issueId}`,
      };
    case 'ISSUES':
      return { path: '/issues' };
    case 'TEAM_RULES':
      return { path: teamSettingPath('RULE') };
    case 'TASK_UPDATE':
      return { path: '/tasks/updates' };
    case 'TASK':
      return {
        path: link.taskId === undefined ? '/tasks' : `/tasks/${link.taskId}`,
      };
    case 'FEEDBACK':
      return { path: '/feedback' };
    case 'TEAM_MEMBERS':
      return { path: teamSettingPath('MEMBER') };
    case 'APPLICANT':
      return {
        path:
          link.postId === undefined
            ? '/recruit'
            : `/recruit/posts/${link.postId}`,
      };
    case 'MY_APPLICATION':
      return { path: '/find-team/applications' };
    case 'ADMIN_FEEDBACKS':
      return { path: '/admin/service-feedbacks' };
    case 'ADMIN_JOB_POST':
      return {
        path:
          link.postId === undefined
            ? '/admin/job-post-reports'
            : `/admin/job-posts/${link.postId}`,
      };
    default:
      return { path: '/' };
  }
};
