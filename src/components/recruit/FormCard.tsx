import { useId } from 'react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface FormCardProps {
  title: string;
  className?: string;
  children: ReactNode;
}

// 회색 상자 + 제목 (공고 작성 · 면접 시간 · 프로필 · 지원서의 묶음)
const FormCard = ({ title, className, children }: FormCardProps) => {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        'flex flex-col gap-4 rounded-xl bg-subtle px-4 pt-5 pb-4',
        className,
      )}
    >
      <h2 id={titleId} className="text-sm leading-normal font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
};

export const FIELD_LABEL_CLASS = 'text-[13px] leading-normal font-medium';

export default FormCard;
