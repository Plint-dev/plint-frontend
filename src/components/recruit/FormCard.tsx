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

// 흰 바탕 폼(공고 작성 · 지원용 프로필)의 묶음. 회색 상자 없이 h2 + 칸, 묶음 사이는 얇은 선
// 규칙: 묶음 제목은 h2(text-base) 한 단계, 칸 이름은 FIELD_LABEL_CLASS 한 단계, 필수 *는 칸 이름 뒤에만
// 묶음 사이 간격은 부모가 gap-8(32px) + 선 위 pt-8, 묶음 안 칸 사이는 gap-5(20px). 첫 묶음은 선 없음
export const FormSection = ({
  title,
  className,
  children,
}: Omit<FormCardProps, 'isRequired'>) => {
  const titleId = useId();
  return (
    <section
      aria-labelledby={titleId}
      className={cn(
        'flex flex-col gap-5 border-t border-line pt-8 first:border-t-0 first:pt-0',
        className,
      )}
    >
      <h2 id={titleId} className="text-base leading-normal font-semibold">
        {title}
      </h2>
      {children}
    </section>
  );
};

export const FIELD_LABEL_CLASS = 'text-[13px] leading-normal font-medium';

interface FieldGroupProps {
  // 화면에 보이는 칸 이름 (안쪽 묶음이 aria-label을 따로 가짐)
  label: string;
  isRequired?: boolean;
  error?: string;
  children: ReactNode;
}

// 칩 · 목록처럼 label 태그를 못 붙이는 칸. Input · Textarea(FormField)와 같은 이름 · 간격 · 오류 모양
export const FieldGroup = ({
  label,
  isRequired = false,
  error,
  children,
}: FieldGroupProps) => (
  <div className="flex flex-col gap-1.5">
    <span aria-hidden="true" className={FIELD_LABEL_CLASS}>
      {label}
      {isRequired && (
        <span aria-hidden="true" className="ml-1 text-danger">
          *
        </span>
      )}
    </span>
    {children}
    {error && (
      <p role="alert" className="text-[13px] leading-normal text-danger">
        {error}
      </p>
    )}
  </div>
);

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
