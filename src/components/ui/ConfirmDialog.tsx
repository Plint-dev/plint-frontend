import { useId } from 'react';
import type { ReactNode } from 'react';

import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';

// default: 파랑 · danger: 빨강, 되돌릴 수 없는 일 · info: 버튼 하나
type ConfirmDialogType = 'default' | 'danger' | 'info';

interface ConfirmDialogProps {
  isOpen: boolean;
  type?: ConfirmDialogType;
  title: string;
  description?: string;
  // 바꾸는 대상이나 전/후를 보여줄 때
  target?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  isConfirmDisabled?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  // 반려 · 보류처럼 이유를 받을 때 입력칸을 넣는 자리
  children?: ReactNode;
}

const ConfirmDialog = ({
  isOpen,
  type = 'default',
  title,
  description,
  target,
  confirmLabel = '확인',
  cancelLabel = '취소',
  isConfirmDisabled = false,
  onConfirm,
  onCancel,
  children,
}: ConfirmDialogProps) => {
  const titleId = useId();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      closeOnBackdrop={type !== 'danger'}
      labelledBy={titleId}
      className="flex w-[440px] flex-col gap-4"
    >
      <div className="flex flex-col gap-2 leading-normal">
        <h2 id={titleId} className="text-lg font-semibold">
          {title}
        </h2>
        {/* 한글이 단어 중간에서 끊기지 않게 단어 단위로 줄바꿈 */}
        {description && (
          <p className="text-sm break-keep text-fg-sub">{description}</p>
        )}
      </div>
      {children}
      {target && (
        <div className="rounded-lg bg-subtle px-3.5 py-3 text-sm leading-normal">
          {target}
        </div>
      )}
      <div className="flex justify-end gap-2 pt-2">
        {type !== 'info' && (
          <Button variant="secondary" onClick={onCancel}>
            {cancelLabel}
          </Button>
        )}
        <Button
          variant={type === 'danger' ? 'danger' : 'primary'}
          disabled={isConfirmDisabled}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
};

export default ConfirmDialog;
