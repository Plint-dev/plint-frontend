import { JOB_LABEL } from '@/types/code';

import type {
  IssueCloseReason,
  DecisionResult,
  IssueListItem,
  IssueSeverity,
  IssueSource,
  IssueStatus,
  IssueType,
} from '@/features/issue/types';
import type { ConflictType } from '@/mocks/review';
import type { Job } from '@/types/code';

type DotColor = 'gray' | 'blue' | 'green' | 'yellow' | 'orange' | 'red';

export const ISSUE_TYPE_LABEL: Record<IssueType, string> = {
  PLANNING: '기획',
  POLICY: '정책',
  DESIGN: '디자인',
  DEV: '개발',
  QA: 'QA',
};

// 09 시안 표기 (04 원문 검토의 문제 유형 표기와 다름)
// 서버 탐지 유형 → 화면 유형. 서버 이름이 다른 것(NUMERIC · PRIORITY)만 바꿈 (#46에서 이름을 맞출 때 정리)
const SERVER_DETECT_TYPE: Partial<Record<string, ConflictType>> = {
  NUMERIC: 'NUMBER_MISMATCH',
  PRIORITY: 'PRIORITY_CONFLICT',
};

export const toConflictType = (
  detectType: string | null,
): ConflictType | undefined =>
  detectType === null
    ? undefined
    : (SERVER_DETECT_TYPE[detectType] ??
      (detectType in DETECT_TYPE ? (detectType as ConflictType) : undefined));

export const DETECT_TYPE: Record<
  ConflictType,
  { label: string; color: DotColor }
> = {
  CONTRADICTION: { label: '상호 모순', color: 'orange' },
  NUMBER_MISMATCH: { label: '숫자 불일치', color: 'orange' },
  PRIORITY_CONFLICT: { label: '우선순위 충돌', color: 'orange' },
  AMBIGUOUS: { label: '모호한 표현', color: 'gray' },
  MISSING: { label: '누락', color: 'yellow' },
  INFEASIBLE: { label: '실현 어려움', color: 'yellow' },
  TEAM_RULE: { label: '팀 규칙 위반', color: 'red' },
  LEGAL: { label: '법·규제 리스크', color: 'red' },
};

export const SEVERITY: Record<
  IssueSeverity,
  { label: string; color: DotColor }
> = {
  HIGH: { label: '높음', color: 'red' },
  MEDIUM: { label: '보통', color: 'yellow' },
  LOW: { label: '낮음', color: 'gray' },
};

export const STATUS: Record<IssueStatus, { label: string; color: DotColor }> = {
  DISCUSSION: { label: '논의', color: 'yellow' },
  REQUESTING: { label: '의견 요청 중', color: 'blue' },
  HELD: { label: '보류', color: 'gray' },
  APPROVED: { label: '승인', color: 'green' },
  REJECTED: { label: '반려', color: 'red' },
  APPLIED: { label: '반영', color: 'green' },
  CLOSED: { label: '종료', color: 'gray' },
};

// 종료된 이슈 안내 (09b)
export const CLOSE_REASON_MESSAGE: Record<IssueCloseReason, string> = {
  RULE_CHANGED: '팀 규칙이 바뀌어 종료된 이슈예요.',
  REQ_REPLACED: '요구사항이 새 문장으로 바뀌어 종료된 이슈예요.',
  REQ_DELETED: '요구사항이 기획서에서 삭제되어 종료된 이슈예요.',
  RESOLVED: '해결되어 종료된 이슈예요.',
};

export const SOURCE_LABEL: Record<IssueSource, string> = {
  AI: 'AI가 찾음',
  FEEDBACK: '사용자 피드백',
  MANUAL: '직접 올림',
};

export const DECISION_LABEL: Record<DecisionResult, string> = {
  APPROVED: '승인',
  REJECTED: '반려',
  HELD: '보류',
};

export const isPendingStatus = (status: IssueStatus) =>
  status === 'DISCUSSION' || status === 'REQUESTING' || status === 'HELD';

// '프론트' 표기는 #25에서 JOB_LABEL을 바꿀 때 같이 바뀜
export const memberJobLabel = (member: { jobs: readonly Job[] }) =>
  member.jobs.map((job) => JOB_LABEL[job]).join(', ');

// 담당자 · 받는 사람 고르기에 쓰는 이름 (직무가 있으면 괄호로)
export const memberOptionLabel = (member: {
  name: string;
  jobs: readonly Job[];
}) =>
  member.jobs.length > 0
    ? `${member.name} (${memberJobLabel(member)})`
    : member.name;

// 결정 기한 표시: D-DAY · D-2 · D+1 · -
export const formatDDay = (dDay?: number | null) => {
  if (dDay === undefined || dDay === null) return '-';
  if (dDay === 0) return 'D-DAY';
  return dDay > 0 ? `D-${dDay}` : `D+${-dDay}`;
};

// 목록 요청자 칸: 직접 올린 이슈는 올린 사람, 그 외는 출처
export const requesterLabel = ({
  requester,
}: Pick<IssueListItem, 'requester'>) =>
  requester.kind === 'MEMBER'
    ? (requester.name ?? '-')
    : SOURCE_LABEL[requester.kind];

// 09b 이슈 상세의 장 제목 (쟁점 · AI 참고 선택지 · 의견 · 수정안): 작고 흐리게, 내용이 먼저 보이게
export const SECTION_HEAD =
  'text-xs leading-normal font-semibold tracking-[0.03em] text-fg-sub';
