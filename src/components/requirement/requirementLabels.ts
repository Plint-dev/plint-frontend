import type {
  RequirementChange,
  RequirementPriority,
} from '@/mocks/requirement';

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
export type FilterKind = 'ISSUE' | 'CHANGE' | 'PRIORITY';

export type RequirementFilterValues = Partial<Record<FilterKind, string>>;

export interface FilterOption {
  value: string;
  label: string;
}

export const FILTER_KINDS: Record<
  FilterKind,
  { label: string; description: string; options: FilterOption[] }
> = {
  ISSUE: {
    label: '이슈',
    description: '이슈가 있는 요구사항만',
    options: [
      { value: 'WITH', label: '있음' },
      { value: 'WITHOUT', label: '없음' },
    ],
  },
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
    description: '필수 · 권장 · 선택 · 이번엔 제외 · AI 추천',
    options: [
      ...(['MUST', 'SHOULD', 'COULD', 'EXCLUDED'] as const).map((value) => ({
        value,
        label: PRIORITY_LABEL[value],
      })),
      { value: 'AI', label: 'AI 추천' },
    ],
  },
};
