// NOTI-01 · 02 내 알림

// 누르면 갈 화면. 대상 id는 알림 종류마다 다름
export type NotificationScreen =
  | 'DOCUMENT'
  | 'VERSION_CHECK'
  | 'ISSUES'
  | 'ISSUE'
  | 'TEAM_RULES'
  | 'TASK_UPDATE'
  | 'TASK'
  | 'FEEDBACK'
  | 'TEAM_MEMBERS'
  | 'APPLICANT'
  | 'MY_APPLICATION'
  // 팀 해체 알림: 홈으로
  | 'HOME'
  // Plint 운영자 알림: 운영 콘솔 사용자 피드백 · 신고된 공고
  | 'ADMIN_FEEDBACKS'
  | 'ADMIN_JOB_POST';

export interface NotificationLink {
  screen: NotificationScreen;
  teamId?: number;
  projectId?: number;
  versionId?: number;
  issueId?: number;
  taskId?: number;
  batchId?: number;
  applicationId?: number;
  postId?: number;
}

export interface NotificationItem {
  notificationId: number;
  type: string;
  title: string;
  link: NotificationLink;
  read: boolean;
  // ISO 시각
  createdAt: string;
  // 프로젝트 알림이면 프로젝트 이름, 팀 알림이면 팀 이름만 (없으면 null)
  projectName: string | null;
  teamName: string | null;
}

export interface NotificationListResponse {
  // 안 읽은 알림 수 (목록 페이지와 관계없이 전체)
  unread: number;
  items: NotificationItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

export interface NotificationReadResponse {
  unread: number;
}
