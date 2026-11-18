import type { NotificationLink } from '@/features/notification/types';

// 백엔드 home · notice DTO와 같은 필드 이름. 날짜는 'YYYY-MM-DD', 시각은 오프셋 포함

// TEAM-21 홈 대시보드 통계 (월 ~ 일, 서울 기준)
export interface HomeStatsResponse {
  weekStart: string;
  weekEnd: string;
  // 팀 전체 프로젝트의 날짜별 새 이슈 (이번 주 이슈)
  team: {
    days: { date: string; created: number; busy: boolean }[];
    total: number;
    // 지난주 새 이슈 수
    previousTotal: number;
    // 하루 새 이슈가 이 수 이상이면 busy
    busyThreshold: number;
  };
  // 고른 프로젝트의 날짜별 새 이슈 · 해결 (프로젝트 이슈)
  project: {
    days: { date: string; created: number; resolved: number }[];
    createdTotal: number;
    resolvedTotal: number;
    previousCreatedTotal: number;
    previousResolvedTotal: number;
    // 결정 전(논의 · 의견 요청 · 보류) 이슈 수
    open: number;
  };
}

export type HomeRequestKind =
  'OPINION_REQUEST' | 'ISSUE_ASSIGNED' | 'TASK_UPDATE';

// NOTI-03 홈 내 요청 건 (안 읽은 것만, 최신순)
export interface HomeRequestItem {
  // 열 때 이 id로 알림 읽음(NOTI-02)
  notificationId: number;
  kind: HomeRequestKind;
  title: string;
  // 이슈 제목 또는 갱신안 변경 수 요약 (없으면 null)
  description: string | null;
  createdAt: string;
  link: NotificationLink;
}

export interface HomeRequestsResponse {
  // 안 읽은 요청 건 전체 수 (items는 size개까지)
  total: number;
  items: HomeRequestItem[];
}

export type NoticeKind = 'MAINTENANCE' | 'UPDATE' | 'NOTICE';

// NOTICE-02 관리자 공지 목록 (최신순)
export interface NoticeItem {
  noticeId: number;
  kind: NoticeKind;
  title: string;
  createdAt: string;
  read: boolean;
  // 읽지 않았고 올린 지 7일 이내
  isNew: boolean;
}

export interface NoticeListResponse {
  // isNew인 공지 수
  newCount: number;
  items: NoticeItem[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

// NOTICE-03 (열면 그 공지만 읽음)
export interface NoticeDetail {
  noticeId: number;
  kind: NoticeKind;
  title: string;
  content: string;
  createdAt: string;
}
