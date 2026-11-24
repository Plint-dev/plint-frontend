import type { ServiceFeedbackKind } from '@/features/serviceFeedback/types';

export const SERVICE_FEEDBACK_KIND_LABEL: Record<ServiceFeedbackKind, string> =
  {
    INCONVENIENT: '불편',
    BUG: '오류',
    SUGGESTION: '제안',
    ETC: '기타',
  };
