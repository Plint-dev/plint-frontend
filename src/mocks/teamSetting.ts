// TODO: 팀 알림 설정 API 연결 후 조회 값으로 교체

// 즉시: 바로 메일 · 요약: 요약 메일 받을 시간에 모아서 · 끄기
export type NotifyMode = 'INSTANT' | 'DIGEST' | 'OFF';

export interface NotifyItem {
  key: string;
  label: string;
  mode: NotifyMode;
  // 내가 담당자인 이슈처럼 항상 즉시로 고정된 항목
  isLocked?: boolean;
}

export interface NotifyGroup {
  label: string;
  items: NotifyItem[];
}

export interface TeamNotifySettings {
  groups: NotifyGroup[];
  // 'HH:mm', 최대 3개
  digestTimes: string[];
  quietHours: { isOn: boolean; start: string; end: string };
}

export const MAX_DIGEST_TIMES = 3;

export const MOCK_TEAM_NOTIFY: TeamNotifySettings = {
  groups: [
    {
      label: '기획서 · 요구사항',
      items: [
        { key: 'DOC_VERSION', label: '새 기획서 버전', mode: 'DIGEST' },
        {
          key: 'RULE_RECHECK',
          label: '규칙 변경 후 다시 검사 결과',
          mode: 'INSTANT',
        },
        { key: 'VERSION_REVIEW', label: '새 버전 확인 필요', mode: 'INSTANT' },
      ],
    },
    {
      label: '이슈 · 결정',
      items: [
        { key: 'ISSUE_NEW', label: '새 이슈', mode: 'INSTANT' },
        {
          key: 'ISSUE_ASSIGNED',
          label: '내가 담당자인 이슈',
          mode: 'INSTANT',
          isLocked: true,
        },
        { key: 'ISSUE_DUE', label: '결정 기한 임박', mode: 'INSTANT' },
        { key: 'OPINION_REQUEST', label: '의견 요청 받음', mode: 'INSTANT' },
        { key: 'OPINION_ARRIVED', label: '의견 답 도착', mode: 'DIGEST' },
        { key: 'ISSUE_DECIDED', label: '결정 완료', mode: 'DIGEST' },
        { key: 'ISSUE_STALE', label: '미결 이슈 정리', mode: 'DIGEST' },
      ],
    },
    {
      label: '태스크',
      items: [
        { key: 'TASK_UPDATE', label: '태스크 갱신안 생김', mode: 'INSTANT' },
        { key: 'TASK_ASSIGNEE', label: '태스크 담당 바뀜', mode: 'INSTANT' },
        { key: 'TASK_DELAY', label: '태스크 일정 밀림', mode: 'INSTANT' },
        {
          key: 'TASK_REQUIREMENT',
          label: '진행 중 태스크의 요구사항 바뀜',
          mode: 'INSTANT',
        },
        { key: 'TASK_UNBLOCKED', label: '막힌 태스크 풀림', mode: 'INSTANT' },
      ],
    },
    {
      label: '피드백',
      items: [
        { key: 'FEEDBACK_SURGE', label: '피드백 급증', mode: 'INSTANT' },
        {
          key: 'FEEDBACK_COLLECT_FAIL',
          label: '자동 수집 실패',
          mode: 'INSTANT',
        },
      ],
    },
    {
      label: '팀',
      items: [
        { key: 'MEMBER_PENDING', label: '멤버 승인 대기', mode: 'INSTANT' },
        { key: 'INVITE_EXPIRED', label: '초대 만료', mode: 'DIGEST' },
        {
          key: 'ADMIN_CHANGED',
          label: '관리자 권한 받음 · 해제됨',
          mode: 'INSTANT',
        },
        { key: 'OWNER_TRANSFERRED', label: '대표 위임받음', mode: 'INSTANT' },
      ],
    },
    {
      label: '팀원 모집',
      items: [
        { key: 'APPLICANT_NEW', label: '새 지원자', mode: 'INSTANT' },
        {
          key: 'INTERVIEW_PICKED',
          label: '지원자가 면접 시간 고름',
          mode: 'INSTANT',
        },
      ],
    },
  ],
  digestTimes: ['09:00', '18:00'],
  quietHours: { isOn: true, start: '22:00', end: '08:00' },
};
