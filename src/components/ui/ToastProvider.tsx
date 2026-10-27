import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { createPortal } from 'react-dom';

import Toast from '@/components/ui/Toast';
import { ToastContext } from '@/components/ui/toastContext';

import type { ToastOptions } from '@/components/ui/toastContext';

interface ToastProviderProps {
  children: ReactNode;
}

const DURATION_MS = 4000;
const DURATION_WITH_ACTION_MS = 6000;

// 열린 모달 바깥은 inert라 토스트 버튼을 누를 수 없음 → 맨 위 모달 안에 렌더링
const getTopOpenDialog = () => {
  const dialogs = document.querySelectorAll<HTMLDialogElement>('dialog[open]');
  return dialogs[dialogs.length - 1] ?? null;
};

const ToastProvider = ({ children }: ToastProviderProps) => {
  const [toast, setToast] = useState<ToastOptions | null>(null);
  const [host, setHost] = useState<HTMLDialogElement | null>(null);
  const timerRef = useRef<number | undefined>(undefined);
  const containerRef = useRef<HTMLDivElement>(null);

  const hideToast = useCallback(() => {
    window.clearTimeout(timerRef.current);
    setToast(null);
  }, []);

  const showToast = useCallback(
    (options: ToastOptions) => {
      window.clearTimeout(timerRef.current);
      setHost(getTopOpenDialog());
      setToast(options);
      timerRef.current = window.setTimeout(
        hideToast,
        options.action ? DURATION_WITH_ACTION_MS : DURATION_MS,
      );
    },
    [hideToast],
  );

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  // 모달이 닫히면 토스트를 body로 되돌림
  useEffect(() => {
    if (!host) return;

    const handleClose = () => setHost(null);
    host.addEventListener('close', handleClose);
    return () => host.removeEventListener('close', handleClose);
  }, [host]);

  // 모달보다 위에 보이도록 popover 맨 위 레이어에 띄움.
  // 읽기 프로그램 알림이 끊기지 않게 늘 열어 두고, 토스트가 바뀔 때마다 다시 열어 맨 앞으로
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (container.matches(':popover-open')) container.hidePopover();
    container.showPopover();
  }, [toast, host]);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext value={value}>
      {children}
      {createPortal(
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
                    // 콜백이 새 토스트를 띄울 수 있어서 먼저 닫음
                    hideToast();
                    toast.action?.onClick();
                  },
                }
              }
            />
          )}
        </div>,
        host ?? document.body,
      )}
    </ToastContext>
  );
};

export default ToastProvider;
