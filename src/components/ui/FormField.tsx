import type { ReactNode } from 'react';

interface FormFieldProps {
  id: string;
  label?: string;
  error?: string;
  // 칸 아래 안내 문구. 오류가 있으면 오류로 바뀜
  hint?: string;
  className?: string;
  children: ReactNode;
}

// 입력 오류는 토스트가 아니라 칸 바로 아래에 표시 (Figma 얼럿/입력 오류)
const FormField = ({
  id,
  label,
  error,
  hint,
  className,
  children,
}: FormFieldProps) => {
  return (
    <div className={className ?? 'flex w-full flex-col gap-1.5'}>
      {label && (
        <label htmlFor={id} className="text-[13px] leading-normal font-medium">
          {label}
        </label>
      )}
      {children}
      {error && (
        <p
          id={`${id}-error`}
          className="text-[13px] leading-normal text-danger"
        >
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={`${id}-hint`} className="text-xs leading-normal text-fg-sub">
          {hint}
        </p>
      )}
    </div>
  );
};

export default FormField;
