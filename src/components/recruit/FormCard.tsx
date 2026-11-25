import { useId } from 'react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface FormCardProps {
  title: string;
  // 제목 자체가 꼭 채울 칸의 이름일 때 (예: 모집 역할과 인원)
  isRequired?: boolean;
  className?: string;
  children: ReactNode;
}

// 회색 상자 + 제목 (공고 작성 · 면접 시간 · 프로필 · 지원서의 묶음)
const FormCard = ({
  title,
  isRequired = false,
  className,
  children,
}: FormCardProps) => {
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
        {isRequired && <RequiredMark />}
      </h2>
      {children}
    </section>
  );
};

export const FIELD_LABEL_CLASS = 'text-[13px] leading-normal font-medium';

// 직접 만든 칸 이름 뒤 빨간 * (Input · Textarea의 isRequired와 같은 모양). 화면 읽기 프로그램에는 "(필수)"
export const RequiredMark = () => (
  <>
    <span aria-hidden="true" className="ml-1 text-danger">
      *
    </span>
    <span className="sr-only">(필수)</span>
  </>
);

export default FormCard;
