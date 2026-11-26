import { useEffect, useRef } from 'react';
import type { MouseEvent, ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  // 위험한 작업은 false — 배경 클릭으로 닫히지 않음
  closeOnBackdrop?: boolean;
  // 제목 요소의 id. 스크린 리더가 창 이름으로 읽음
  labelledBy: string;
  // 창 밖으로 펼친 목록(Popover)이 잘리지 않게 함. 창이 화면보다 길면 쓰지 않음
  allowOverflow?: boolean;
  className?: string;
  children: ReactNode;
}

// 네이티브 <dialog> 사용: 포커스 가두기 · Esc · 맨 위 레이어를 브라우저가 처리
const Modal = ({
  isOpen,
  onClose,
  closeOnBackdrop = true,
  labelledBy,
  allowOverflow = false,
  className,
  children,
}: ModalProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen && !dialog.open) {
      dialog.showModal();
      // 브라우저는 첫 버튼(보통 취소)에 포커스를 줌. data-autofocus가 있으면 그쪽으로 (엔터로 확인)
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    }
    if (!isOpen && dialog.open) dialog.close();
  }, [isOpen]);

  const handleClick = (event: MouseEvent<HTMLDialogElement>) => {
    if (closeOnBackdrop && event.target === event.currentTarget) onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      onCancel={(event) => {
        // 브라우저가 직접 닫지 않게 막고, 닫기는 부모의 isOpen으로만
        event.preventDefault();
        onClose();
      }}
      onClick={handleClick}
      className={cn(
        // 열릴 때 창 자체에 가는 포커스는 선을 그리지 않음 (안의 버튼 · 입력 칸 포커스는 그대로)
        'm-auto max-h-none max-w-none bg-transparent p-4 outline-none backdrop:bg-dim',
        allowOverflow && 'overflow-visible',
      )}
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
