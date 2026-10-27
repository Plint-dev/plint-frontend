import { useEffect, useRef } from 'react';
import type { MouseEvent, ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  // 위험한 작업은 false — 배경 클릭으로 닫히지 않음
  closeOnBackdrop?: boolean;
  labelledBy?: string;
  className?: string;
  children: ReactNode;
}

// 네이티브 <dialog> 사용: 포커스 가두기 · Esc · 맨 위 레이어를 브라우저가 처리
const Modal = ({
  isOpen,
  onClose,
  closeOnBackdrop = true,
  labelledBy,
  className,
  children,
}: ModalProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) dialog.showModal();
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  // 배경(dialog 자신)을 눌렀을 때만 닫기. 안쪽 패널 클릭은 무시
  const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (closeOnBackdrop && event.target === event.currentTarget) onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        // Esc는 취소와 같음. 열림 상태는 부모가 관리
        event.preventDefault();
        onClose();
      }}
      onClick={handleClick}
      className="m-auto max-h-none max-w-none bg-transparent p-4 backdrop:bg-dim"
    >
      <div
        className={cn(
          'max-w-[calc(100vw-32px)] rounded-xl bg-surface p-7 text-fg shadow-pop',
          className,
        )}
      >
        {children}
      </div>
    </dialog>
  );
};

export default Modal;
