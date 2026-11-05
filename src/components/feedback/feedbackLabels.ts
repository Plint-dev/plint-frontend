import type { FeedbackCategory, FeedbackSource } from '@/mocks/feedback';

export const FEEDBACK_CATEGORY: Record<
  FeedbackCategory,
  { label: string; dotClass: string; textClass: string }
> = {
  BUG: { label: '버그', dotClass: 'bg-danger', textClass: 'text-danger' },
  COMPLAINT: {
    label: '불편',
    dotClass: 'bg-warning',
    textClass: 'text-warning',
  },
  SUGGESTION: {
    label: '제안',
    dotClass: 'bg-primary',
    textClass: 'text-primary',
  },
  PRAISE: { label: '긍정', dotClass: 'bg-success', textClass: 'text-success' },
};

export const FEEDBACK_CATEGORIES = Object.keys(
  FEEDBACK_CATEGORY,
) as FeedbackCategory[];

export const FEEDBACK_SOURCE_LABEL: Record<FeedbackSource, string> = {
  FORM: '공개 폼',
  APP_STORE: '앱스토어',
  PLAY_STORE: '플레이스토어',
  CSV: '설문 CSV',
};

export const FEEDBACK_SOURCES = Object.keys(
  FEEDBACK_SOURCE_LABEL,
) as FeedbackSource[];
