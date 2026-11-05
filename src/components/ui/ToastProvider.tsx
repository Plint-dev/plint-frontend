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
  const [host, setHost] = useState<HTMLDialogElement | null>(getTopOpenDialog);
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
        options.duration ??
          (options.action ? DURATION_WITH_ACTION_MS : DURATION_MS),
      );
    },
    [hideToast],
  );

  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  // 토스트가 떠 있는 중에 모달이 열리거나 닫혀도 렌더링 위치를 따라감
  useEffect(() => {
    const observer = new MutationObserver(() => setHost(getTopOpenDialog()));
    observer.observe(document.body, {
      subtree: true,
      // 모달 요소가 통째로 사라지는 경우(조건부 렌더링)도 잡음
      childList: true,
      attributeFilter: ['open'],
    });
    return () => observer.disconnect();
  }, []);

  // 모달보다 위에 보이도록 popover 맨 위 레이어에 띄움.
  // 읽기 프로그램 알림이 끊기지 않게 늘 열어 두고, 토스트가 바뀔 때마다 다시 열어 맨 앞으로
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    // 토스트를 띄운 모달이 같이 사라졌으면 남은 맨 위 모달(없으면 body)로 옮긴 뒤 다시 엶
    if (!container.isConnected) {
      setHost(getTopOpenDialog());
      return;
    }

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
        // 모달이 열린 채로 DOM에서 빠지면 open 속성 변화가 없어 감지 못 함 → body로
        host?.isConnected ? host : document.body,
      )}
    </ToastContext>
  );
};

export default ToastProvider;
