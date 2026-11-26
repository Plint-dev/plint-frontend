// 백엔드 schedule DTO와 같은 필드 이름. 날짜는 Asia/Seoul 기준 'YYYY-MM-DD', 시간은 'HH:mm'

export type ScheduleVisibility = 'TEAM' | 'PERSONAL';

// 캘린더에 보이는 종류 (화면 구분). 일정은 공개 범위 · 면접 여부로, 기획 쪽은 버전 · 결정으로 나눔
export type ScheduleKind =
  | 'VERSION'
  | 'DECISION_DUE'
  | 'TEAM'
  // 공개 범위가 개인인 일정. 나에게만 보임
  | 'PERSONAL'
  | 'INTERVIEW'
  // 태스크 막대 (개발 직무만). 잠긴 태스크는 연결 요구사항에 결정 대기 이슈가 있어 시작할 수 없음
  | 'TASK'
  | 'BLOCKED_TASK';

export interface CalendarEvent {
  eventId: number;
  title: string;
  visibility: ScheduleVisibility;
  startDate: string;
  endDate: string;
  // 종일 일정이면 null
  startTime: string | null;
  endTime: string | null;
  memo: string | null;
  // 장소 (없으면 null)
  location: string | null;
  // 면접 자동 일정 (팀원 모집에서만 바꿀 수 있음)
  interview: boolean;
  // 내가 만든 일정 (고치기 · 지우기 가능)
  mine: boolean;
  // 일정을 추가한 사람 이름
  ownerName: string;
}

export interface CalendarVersion {
  date: string;
  version: string;
  versionId: number;
  // 바로 앞 버전보다 바뀐 요구사항 수 (첫 버전은 0)
  changeCount: number;
}

export interface CalendarDecision {
  date: string;
  // I-04
  label: string;
  // 내가 담당인 결정 전 이슈의 결정 기한만 옴
  kind: 'DEADLINE';
  issueId: number;
}

export interface CalendarTask {
  taskId: number;
  // T-08
  label: string;
  title: string;
  startDate: string;
  endDate: string;
  mine: boolean;
  // 연결 요구사항에 결정 대기 이슈가 있어 시작할 수 없음
  blocked: boolean;
}

// CAL-01. tasks는 개발 직무에게만 (아니면 빈 배열)
export interface CalendarResponse {
  events: CalendarEvent[];
  versions: CalendarVersion[];
  decisions: CalendarDecision[];
  tasks: CalendarTask[];
}

// 보이는 기간 (최대 6개월)
export interface CalendarParams {
  from: string;
  to: string;
  myTasksOnly: boolean;
}

// CAL-02 · 03. 시작 · 끝 시간을 둘 다 비우면 종일 일정 (5분 단위). 수정은 보낸 칸만 바뀜
export interface EventRequest {
  title?: string;
  visibility?: ScheduleVisibility;
  startDate?: string;
  endDate?: string;
  startTime?: string;
  endTime?: string;
  // 수정에서 빈 문자열이면 메모 지움
  memo?: string;
  // 수정에서 빈 문자열이면 장소 지움
  location?: string;
  // 수정에서만: true면 시간을 지워 종일 일정으로
  clearTime?: boolean;
}

export interface EventIdResponse {
  eventId: number;
}
