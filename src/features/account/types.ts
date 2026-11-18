// 백엔드 user · auth DTO와 같은 필드 이름 (마이페이지 AUTH-13 ~ 19)

// AUTH-13 · 14
export interface AccountResponse {
  name: string;
  // 1시간 동안 열리는 링크 (없으면 null → 글자 아바타)
  profileImageUrl: string | null;
}

// 홈 4칸 중 관리자 공지를 뺀 3칸에 넣을 수 있는 정보
export type HomeWidget =
  | 'WEEK_ISSUES'
  | 'PROJECT_ISSUES'
  | 'MY_REQUESTS'
  | 'MY_TASKS'
  | 'ISSUES_TO_DECIDE'
  | 'RECRUITING';

// AUTH-15 · 16
export interface HomeSettingsResponse {
  // 내 칸 (순서대로 3개). 저장한 적 없으면 기본값
  widgets: HomeWidget[];
  // 고를 수 있는 칸
  available: HomeWidget[];
}

// AUTH-17 로그인한 기기 (최근에 쓴 순)
export interface LoginSession {
  sessionId: string;
  // 브라우저 · OS 요약 (예: "Chrome · macOS")
  device: string;
  ip: string | null;
  createdAt: string;
  lastUsedAt: string | null;
  // 지금 이 화면을 연 기기
  current: boolean;
}
