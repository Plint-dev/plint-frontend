import type {
  RequirementChange,
  RequirementPriority,
} from '@/features/requirement/types';

// AI가 아직 우선순위를 정하지 못한 요구사항
export const NO_PRIORITY_LABEL = '미정';

export const PRIORITY_LABEL: Record<RequirementPriority, string> = {
  MUST: '필수',
  SHOULD: '권장',
  COULD: '선택',
  EXCLUDED: '이번엔 제외',
};

// 08c 우선순위 고르기 설명
export const PRIORITY_DESCRIPTION: Record<RequirementPriority, string> = {
  MUST: '꼭 만들어야 해요',
  SHOULD: '되도록 만들어요',
  COULD: '여유가 있으면 만들어요',
  EXCLUDED: '기획서에는 두고 이번에는 만들지 않아요',
};

export const CHANGE_LABEL: Record<RequirementChange, string> = {
  MODIFIED: '수정',
  ADDED: '추가',
  DELETED: '삭제',
};

// 08b + 필터 종류
// TODO: 이슈 있음 · 없음, 우선순위 AI 추천만 필터는 REQ-01에 없어 뺌 (백엔드 이슈 요청)
export type FilterKind = 'CHANGE' | 'PRIORITY';

// 같은 종류 안에서 여러 값 (서버는 같은 종류를 OR로 거름)
export type RequirementFilterValues = Partial<Record<FilterKind, string[]>>;

export interface FilterOption {
  value: string;
  label: string;
}

export const FILTER_KINDS: Record<
  FilterKind,
  { label: string; description: string; options: FilterOption[] }
> = {
  CHANGE: {
    label: '변경',
    description: '수정 · 추가 · 삭제',
    options: (['MODIFIED', 'ADDED', 'DELETED'] as const).map((value) => ({
      value,
      label: CHANGE_LABEL[value],
    })),
  },
  PRIORITY: {
    label: '우선순위',
    description: '필수 · 권장 · 선택 · 이번엔 제외',
    options: (['MUST', 'SHOULD', 'COULD', 'EXCLUDED'] as const).map(
      (value) => ({ value, label: PRIORITY_LABEL[value] }),
    ),
  },
};

// 글자로만 읽을 때 (화면 읽기 프로그램용). 화면에는 PriorityText
export const getPriorityText = (
  priority: RequirementPriority | null,
  isConfirmed: boolean,
) =>
  `${priority ? PRIORITY_LABEL[priority] : NO_PRIORITY_LABEL}${
    isConfirmed ? '' : ', 확인 전'
  }`;
