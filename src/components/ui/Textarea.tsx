import { useId } from 'react';
import type { ComponentProps } from 'react';

import FormField from '@/components/ui/FormField';
import { cn } from '@/lib/cn';

interface TextareaProps extends ComponentProps<'textarea'> {
  label?: string;
  error?: string;
}

const Textarea = ({
  label,
  error,
  id,
  className,
  'aria-invalid': ariaInvalid,
  'aria-describedby': ariaDescribedBy,
  ...props
}: TextareaProps) => {
  const generatedId = useId();
  const textareaId = id ?? generatedId;

  return (
    <FormField id={textareaId} label={label} error={error}>
      <textarea
        id={textareaId}
        aria-invalid={error ? true : ariaInvalid}
        aria-describedby={
          [ariaDescribedBy, error && `${textareaId}-error`]
            .filter(Boolean)
            .join(' ') || undefined
        }
        className={cn(
          'h-22 w-full resize-none rounded-lg border bg-fill p-3 text-sm leading-normal text-fg outline-none placeholder:text-fg-muted disabled:cursor-not-allowed disabled:text-fg-disabled',
          error
            ? 'border-danger focus:ring-[0.5px] focus:ring-danger'
            : 'border-transparent focus:border-primary focus:ring-[0.5px] focus:ring-primary',
          className,
        )}
        {...props}
      />
    </FormField>
  );
};

export default Textarea;
