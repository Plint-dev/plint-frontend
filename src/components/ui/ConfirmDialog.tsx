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
      className="w-[440px]"
    >
      {/* 확인 버튼이 submit이라 입력 칸에서 엔터를 쳐도 확인 (막혀 있으면 무시) */}
      <form
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          event.preventDefault();
          // 바깥 화면의 form까지 제출되지 않게 (React 트리로 올라가는 submit)
          event.stopPropagation();
          if (!isConfirmDisabled) onConfirm();
        }}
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
            type="submit"
            variant={type === 'danger' ? 'danger' : 'primary'}
            disabled={isConfirmDisabled}
            // 엔터로 확인 · 이동이 되게 확인 버튼에 포커스. 되돌릴 수 없는 일(danger)은 실수로 엔터를 쳐도 안 되게 취소에 둠
            // 입력 칸이 있으면 브라우저가 그 칸에 포커스를 주고, 칸에서 엔터를 치면 확인 (form 제출)
            data-autofocus={type !== 'danger' && !children ? true : undefined}
          >
            {confirmLabel}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

export default ConfirmDialog;
