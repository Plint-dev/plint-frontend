import { useId } from 'react';
import type { ComponentProps } from 'react';

import FormField from '@/components/ui/FormField';
import { cn } from '@/lib/cn';

interface TextareaProps extends ComponentProps<'textarea'> {
  label?: string;
  error?: string;
}

const Textarea = ({ label, error, id, className, ...props }: TextareaProps) => {
  const generatedId = useId();
  const textareaId = id ?? generatedId;

  return (
    <FormField id={textareaId} label={label} error={error}>
      <textarea
        id={textareaId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${textareaId}-error` : undefined}
        className={cn(
          'h-22 w-full resize-none rounded-lg border bg-fill p-3 text-sm leading-normal text-fg outline-none placeholder:text-fg-muted disabled:cursor-not-allowed disabled:text-fg-disabled',
          error
            ? 'border-danger'
            : 'border-transparent focus:border-primary focus:ring-[0.5px] focus:ring-primary',
          className,
        )}
        {...props}
      />
    </FormField>
  );
};

export default Textarea;
