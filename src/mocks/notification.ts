// TODO: 알림 목록 · 읽음 처리 API 연결 (#55, NOTI-01 · NOTI-02)

export interface AppNotification {
  id: number;
  title: string;
  // 누르면 이동할 화면
  link: string;
  read: boolean;
  // ISO 시각
  createdAt: string;
}

// 받은 시간 표시 기준 (목업 기준일 10/14 15:00)
export const MOCK_NOTIFICATION_NOW = '2026-10-14T15:00:00+09:00';

// 최신순
export const MOCK_NOTIFICATIONS: AppNotification[] = [
  {
    id: 6,
    title: '박도현 님이 I-05에 의견을 보냈어요',
    link: '/issues/5',
    read: false,
    createdAt: '2026-10-14T14:52:00+09:00',
  },
  {
    id: 5,
    title: 'I-05 결정 기한이 오늘이에요',
    link: '/issues/5',
    read: false,
    createdAt: '2026-10-14T09:00:00+09:00',
  },
  {
    id: 4,
    title: 'minsu@groserylab.kr 님이 팀 합류 승인을 기다려요',
    link: '/members',
    read: false,
    createdAt: '2026-10-13T18:20:00+09:00',
  },
  {
    id: 3,
    title: '태스크 갱신안 3개가 생겼어요',
    link: '/tasks/updates',
    read: true,
    createdAt: '2026-10-12T11:05:00+09:00',
  },
  {
    id: 2,
    title: '기획서 v2가 올라왔어요',
    link: '/documents/review',
    read: true,
    createdAt: '2026-10-10T16:40:00+09:00',
  },
];
