// TODO: #52 태스크 API 연결 후 서버 타입으로 교체 (홈 내 태스크 표)

export type HomeTaskStatus = 'TODO' | 'IN_PROGRESS';

export interface HomeTask {
  id: number;
  code: string;
  title: string;
  status: HomeTaskStatus;
  // 기획 변경으로 내용이 바뀐 태스크
  isChanged: boolean;
  isBlocked: boolean;
  // 막힌 원인 결정 (예: I-05)
  decisionCode?: string;
  period: string;
}
