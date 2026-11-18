// TODO: 백엔드 #146~#151 (지원용 프로필 여러 개 · 로그인 기기 · 홈 화면 설정) 연결 후 서버 타입으로 교체
// 20a ~ 20c 마이페이지 목 데이터. 문구는 시안 예시

export interface ApplyProfile {
  id: number;
  title: string;
  isDefault: boolean;
  isPublic: boolean;
  skills: string[];
  github: string | null;
}

export const MOCK_APPLY_PROFILES: ApplyProfile[] = [
  {
    id: 1,
    title: '기획 · 3년 차',
    isDefault: true,
    isPublic: true,
    skills: ['Figma', 'Notion', 'SQL'],
    github: 'seoyun-han',
  },
  {
    id: 2,
    title: '프론트엔드 · 1년 차',
    isDefault: false,
    isPublic: false,
    skills: ['React', 'TypeScript'],
    github: null,
  },
];

export interface LoginDevice {
  id: number;
  name: string;
  lastSeen: string | null;
  isCurrent: boolean;
}

export const MOCK_LOGIN_DEVICES: LoginDevice[] = [
  { id: 1, name: 'Chrome · macOS', lastSeen: null, isCurrent: true },
  { id: 2, name: 'Safari · iPhone', lastSeen: '11/15', isCurrent: false },
];

// 20b 홈 칸에 넣을 수 있는 정보
export type HomeWidget =
  | 'WEEKLY_ISSUE'
  | 'PROJECT_ISSUE'
  | 'DECISION_DUE'
  | 'MY_TASK'
  | 'MY_REQUEST'
  | 'TEAM_PROGRESS';

export interface HomeWidgetOption {
  value: HomeWidget;
  title: string;
  // 홈 미리보기 칸 설명
  summary: string;
  // 고르는 목록 설명
  description: string;
  audience: string;
  preview: 'week' | 'project' | 'list';
}

export const HOME_WIDGETS: HomeWidgetOption[] = [
  {
    value: 'WEEKLY_ISSUE',
    title: '이번 주 이슈',
    summary: '꺾은선 · 이슈 많은 날 강조',
    description: '날짜별 새 이슈 수 · 이슈 많은 날 강조',
    audience: '모두',
    preview: 'week',
  },
  {
    value: 'PROJECT_ISSUE',
    title: '프로젝트 이슈',
    summary: '새 이슈 · 해결 꺾은선',
    description: '지금 프로젝트의 새 이슈 · 해결 추이',
    audience: '모두',
    preview: 'project',
  },
  {
    value: 'DECISION_DUE',
    title: '결정 마감 임박',
    summary: '기한이 가까운 결정',
    description: '기한이 가까운 결정과 막힌 태스크',
    audience: '관리자 · 기획',
    preview: 'list',
  },
  {
    value: 'MY_TASK',
    title: '내 태스크',
    summary: '진행 중 태스크',
    description: '진행 중 태스크 · 갱신안',
    audience: '개발',
    preview: 'list',
  },
  {
    value: 'MY_REQUEST',
    title: '요청 건',
    summary: '안 읽은 요청 목록',
    description: '안 읽은 의견 요청 · 담당 지정',
    audience: '모두',
    preview: 'list',
  },
  {
    value: 'TEAM_PROGRESS',
    title: '팀 진행 상황',
    summary: '이슈 해결률 · 태스크 완료율',
    description: '이슈 해결률 · 태스크 완료율',
    audience: '모두',
    preview: 'list',
  },
];

// 4번 칸은 관리자 공지로 고정
export const DEFAULT_HOME_SLOTS: HomeWidget[] = [
  'WEEKLY_ISSUE',
  'PROJECT_ISSUE',
  'MY_REQUEST',
];
