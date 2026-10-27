import { createContext } from 'react';

// default: 문구만 · error: 빨간 점 (+ 다시 시도) · info: 회색 점, 막힌 이유 알림
export type ToastType = 'default' | 'error' | 'info';

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  message: string;
  type?: ToastType;
  action?: ToastAction;
}

export interface ToastContextValue {
  showToast: (options: ToastOptions) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);
