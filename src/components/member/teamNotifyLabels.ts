import type { NotifyGroup } from '@/features/team/types';

export const NOTIFY_GROUP_LABEL: Record<NotifyGroup, string> = {
  DOCUMENT: '기획서 · 요구사항',
  ISSUE: '이슈 · 결정',
  TASK: '태스크',
  FEEDBACK: '피드백',
  TEAM: '팀',
  RECRUIT: '팀원 모집',
};

// 서버 알림 종류 (백엔드 NotificationCatalog). 모르는 종류는 코드 그대로 보여 줌
export const NOTIFY_TYPE_LABEL: Record<string, string> = {
  NEW_DOC_VERSION: '새 기획서 버전',
  VERSION_CHECK_NEEDED: '새 버전 확인 필요',
  RULE_RECHECK_DONE: '규칙 변경 후 다시 검사 결과',
  RULE_CHANGED: '팀 규칙 바뀜',
  NEW_ISSUE: '새 이슈',
  ISSUE_ASSIGNED: '내가 담당자인 이슈',
  DEADLINE_SOON: '결정 기한 임박',
  OPINION_REQUESTED: '의견 요청 받음',
  OPINION_ANSWERED: '의견 답 도착',
  DECISION_DONE: '결정 완료',
  OPEN_ISSUE_DIGEST: '미결 이슈 정리',
  TASK_UPDATE_CREATED: '태스크 갱신안 생김',
  TASK_ASSIGNED: '태스크 담당 바뀜',
  TASK_SCHEDULE_CHANGED: '태스크 일정 밀림',
  REQ_CHANGED_ON_TASK: '진행 중 태스크의 요구사항 바뀜',
  TASK_UNBLOCKED: '막힌 태스크 풀림',
  FEEDBACK_SURGE: '피드백 급증',
  AUTO_COLLECT_FAILED: '자동 수집 실패',
  MEMBER_PENDING: '멤버 승인 대기',
  INVITE_EXPIRED: '초대 만료',
  ADMIN_CHANGED: '관리자 권한 받음 · 해제됨',
  OWNER_TRANSFERRED: '대표 위임받음',
  NEW_APPLICANT: '새 지원자',
  INTERVIEW_SELECTED: '지원자가 면접 시간 고름',
};
