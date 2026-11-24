import { SERVICE_FEEDBACK_KIND_LABEL } from '@/features/serviceFeedback/labels';
import { cn } from '@/lib/cn';

import type { ServiceFeedbackKind } from '@/features/serviceFeedback/types';

// 불편 노랑 · 오류 빨강 · 제안 파랑 · 기타 회색
const KIND_CLASS: Record<ServiceFeedbackKind, string> = {
  INCONVENIENT: 'bg-warning-soft text-warning',
  BUG: 'bg-danger-soft text-danger',
  SUGGESTION: 'bg-primary-soft text-primary',
  ETC: 'bg-secondary text-fg-sub',
};

const ServiceFeedbackKindChip = ({ kind }: { kind: ServiceFeedbackKind }) => (
  <span
    className={cn(
      'shrink-0 rounded px-2 py-0.5 text-xs leading-normal font-medium',
      KIND_CLASS[kind],
    )}
  >
    {SERVICE_FEEDBACK_KIND_LABEL[kind]}
  </span>
);

export default ServiceFeedbackKindChip;
