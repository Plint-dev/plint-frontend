import type {
  FeedbackCategory,
  FeedbackSource,
} from '@/features/feedback/types';

export const FEEDBACK_CATEGORY: Record<
  FeedbackCategory,
  { label: string; dotClass: string; textClass: string }
> = {
  BUG: { label: '버그', dotClass: 'bg-danger', textClass: 'text-danger' },
  INCONVENIENCE: {
    label: '불편',
    dotClass: 'bg-warning',
    textClass: 'text-warning',
  },
  SUGGESTION: {
    label: '제안',
    dotClass: 'bg-primary',
    textClass: 'text-primary',
  },
  POSITIVE: {
    label: '긍정',
    dotClass: 'bg-success',
    textClass: 'text-success',
  },
};

export const FEEDBACK_CATEGORIES = Object.keys(
  FEEDBACK_CATEGORY,
) as FeedbackCategory[];

export const FEEDBACK_SOURCE_LABEL: Record<FeedbackSource, string> = {
  FORM: '공개 폼',
  APP_STORE: '앱스토어',
  PLAY_STORE: '플레이스토어',
};

// AI가 아직 분류하지 않은 피드백
export const FEEDBACK_UNCLASSIFIED = {
  label: '분류 중',
  dotClass: 'bg-fg-faint',
  textClass: 'text-fg-sub',
};

export const FEEDBACK_SOURCES = Object.keys(
  FEEDBACK_SOURCE_LABEL,
) as FeedbackSource[];
