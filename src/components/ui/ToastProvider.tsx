import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';

import Toast from '@/components/ui/Toast';
import { ToastContext } from '@/components/ui/toastContext';

import type { ToastOptions } from '@/components/ui/toastContext';

interface ToastProviderProps {
  children: ReactNode;
}

const DURATION_MS = 4000;
const DURATION_WITH_ACTION_MS = 6000;

// 한 번에 하나만 — 새 토스트가 오면 이전 것을 바로 교체
const ToastProvider = ({ children }: ToastProviderProps) => {
  const [toast, setToast] = useState<ToastOptions | null>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const containerRef = useRef<HTMLDivElement>(null);

  const hideToast = useCallback(() => {
    window.clearTimeout(timerRef.current);
    setToast(null);
  }, []);

  const showToast = useCallback(
    (options: ToastOptions) => {
      window.clearTimeout(timerRef.current);
      setToast(options);
      timerRef.current = window.setTimeout(
        hideToast,
        options.action ? DURATION_WITH_ACTION_MS : DURATION_MS,
      );
    },
    [hideToast],
  );

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  // 확인 창(<dialog>)이 열려 있어도 그 위에 보이도록 popover 맨 위 레이어에 띄움.
  // 읽기 프로그램 알림이 끊기지 않게 늘 열어 두고, 토스트가 바뀔 때마다 다시 열어 맨 앞으로
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (container.matches(':popover-open')) container.hidePopover();
    container.showPopover();
  }, [toast]);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext value={value}>
      {children}
      <div
        ref={containerRef}
        popover="manual"
        role="status"
        aria-live="polite"
        className="inset-auto bottom-8 left-1/2 m-0 -translate-x-1/2 overflow-visible border-0 bg-transparent p-0"
      >
        {toast && (
          <Toast
            message={toast.message}
            type={toast.type}
            action={
              toast.action && {
                label: toast.action.label,
                onClick: () => {
                  toast.action?.onClick();
                  hideToast();
                },
              }
            }
          />
        )}
      </div>
    </ToastContext>
  );
};

export default ToastProvider;
