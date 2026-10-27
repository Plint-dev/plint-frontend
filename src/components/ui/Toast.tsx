import { cn } from '@/lib/cn';

import type { ToastAction, ToastType } from '@/components/ui/toastContext';

interface ToastProps {
  message: string;
  type?: ToastType;
  action?: ToastAction;
}

const Toast = ({ message, type = 'default', action }: ToastProps) => {
  return (
    <div className="flex items-center gap-4 rounded-[10px] bg-dark px-[18px] py-3 text-sm leading-normal whitespace-nowrap shadow-pop">
      <div className="flex items-center gap-2">
        {type !== 'default' && (
          <span
            aria-hidden="true"
            className={cn(
              'size-2 rounded-full',
              type === 'error' ? 'bg-toast-error' : 'bg-fg-muted',
            )}
          />
        )}
        <p className="font-medium text-white">{message}</p>
      </div>
      {action && (
        <button
          type="button"
          onClick={action.onClick}
          className="cursor-pointer font-semibold text-toast-action"
        >
          {action.label}
        </button>
      )}
    </div>
  );
};

export default Toast;
