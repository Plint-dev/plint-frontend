// TODO: 백엔드 #146~#151 (홈 통계 · 요청 건 · 관리자 공지) 연결 후 서버 타입으로 교체
// 02f 홈 4분할 대시보드 목 데이터. 숫자 · 문구는 시안 예시

export interface DayPoint {
  // 11/10
  date: string;
  // 월
  day: string;
}

export interface WeeklyIssuePoint extends DayPoint {
  count: number;
}

export interface ProjectIssuePoint extends DayPoint {
  created: number;
  resolved: number;
}

export type RequestKind = 'OPINION' | 'ASSIGNED' | 'TASK_UPDATE';

export interface HomeRequest {
  id: number;
  kind: RequestKind;
  title: string;
  description: string;
  time: string;
  isRead: boolean;
  path: string;
}

export type NoticeCategory = 'MAINTENANCE' | 'UPDATE' | 'INFO';

export interface HomeNotice {
  id: number;
  category: NoticeCategory;
  title: string;
  body: string;
  // 점검 시간 · 영향 · 문의 같은 요약 표
  details: { label: string; value: string }[];
  author: string;
  postedAt: string;
  isRead: boolean;
}

export interface HomeDashboard {
  weeklyIssues: WeeklyIssuePoint[];
  lastWeekIssueTotal: number;
  projectIssues: ProjectIssuePoint[];
  openIssueCount: number;
  requests: HomeRequest[];
  notices: HomeNotice[];
}

const WEEK: DayPoint[] = [
  { date: '11/10', day: '월' },
  { date: '11/11', day: '화' },
  { date: '11/12', day: '수' },
  { date: '11/13', day: '목' },
  { date: '11/14', day: '금' },
  { date: '11/15', day: '토' },
  { date: '11/16', day: '일' },
];

export const MOCK_DASHBOARD: HomeDashboard = {
  weeklyIssues: WEEK.map((point, index) => ({
    ...point,
    count: [2, 5, 1, 7, 3, 6, 2][index],
  })),
  lastWeekIssueTotal: 22,
  projectIssues: WEEK.map((point, index) => ({
    ...point,
    created: [3, 1, 4, 2, 0, 3, 1][index],
    resolved: [0, 2, 1, 3, 1, 0, 2][index],
  })),
  openIssueCount: 5,
  requests: [
    {
      id: 1,
      kind: 'OPINION',
      title: 'I-05 가입 30초 ↔ 2단계 인증',
      description: '한서윤 님이 의견을 요청했어요 · 답 기한 11/18',
      time: '10분 전',
      isRead: false,
      path: '/issues',
    },
    {
      id: 2,
      kind: 'ASSIGNED',
      title: 'I-07 결제 실패 처리가 빠졌어요',
      description: 'AI가 찾은 이슈의 담당자가 됐어요',
      time: '1시간 전',
      isRead: false,
      path: '/issues',
    },
    {
      id: 3,
      kind: 'TASK_UPDATE',
      title: '요구사항이 바뀌어 갱신안이 생겼어요',
      description: '결정 I-04 반영 · 변경 2 · 추가 1',
      time: '오늘 09:12',
      isRead: false,
      path: '/tasks',
    },
    {
      id: 4,
      kind: 'OPINION',
      title: 'I-06 픽업 취소 기한',
      description: '정민호 님이 의견을 요청했어요 · 답 기한 11/20',
      time: '어제',
      isRead: false,
      path: '/issues',
    },
  ],
  notices: [
    {
      id: 1,
      category: 'MAINTENANCE',
      title: '11/20(목) 02:00 ~ 04:00 서버 점검',
      body: '더 안정적인 서비스를 위해 서버 점검을 진행해요. 점검 시간에는 Plint에 접속할 수 없고, 진행 중이던 AI 분석은 점검이 끝난 뒤 이어서 진행돼요.',
      details: [
        { label: '점검 시간', value: '11/20(목) 02:00 ~ 04:00 (2시간)' },
        { label: '영향', value: '전체 서비스 접속 · 알림 메일 발송' },
        { label: '문의', value: 'plint.team@gmail.com' },
      ],
      author: 'Plint 운영팀',
      postedAt: '2026-11-16',
      isRead: false,
    },
    {
      id: 2,
      category: 'UPDATE',
      title: '새 버전 확인에 “AI 추천 한 번에 적용”이 생겼어요',
      body: '새 버전을 올리면 AI가 추천한 연결을 한 번에 적용할 수 있어요.',
      details: [],
      author: 'Plint 운영팀',
      postedAt: '2026-11-14',
      isRead: false,
    },
    {
      id: 3,
      category: 'INFO',
      title: 'GitHub 저장소 연결이 태스크 상세로 옮겨졌어요',
      body: '저장소 연결은 이제 태스크 상세에서 할 수 있어요.',
      details: [],
      author: 'Plint 운영팀',
      postedAt: '2026-11-12',
      isRead: true,
    },
    {
      id: 4,
      category: 'INFO',
      title: '개인정보 처리방침이 바뀌어요 (11/30 시행)',
      body: '바뀐 개인정보 처리방침은 11/30부터 적용돼요.',
      details: [],
      author: 'Plint 운영팀',
      postedAt: '2026-11-08',
      isRead: true,
    },
  ],
};
