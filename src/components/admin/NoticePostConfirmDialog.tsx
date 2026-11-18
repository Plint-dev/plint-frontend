import { useId } from 'react';

import { NoticeDetailView } from '@/components/home/dashboard/NoticeView';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';

import type { AdminNoticeForm } from '@/features/admin/types';

interface NoticePostConfirmDialogProps {
  isOpen: boolean;
  notice: AdminNoticeForm;
  createdAt: string;
  isSubmitting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

// A3 올리기 확인: 홈 공지 상세 창 모양으로 보여 주고 올림
const NoticePostConfirmDialog = ({
  isOpen,
  notice,
  createdAt,
  isSubmitting = false,
  onCancel,
  onConfirm,
}: NoticePostConfirmDialogProps) => {
  const titleId = useId();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onCancel}
      labelledBy={titleId}
      className="flex w-[536px] flex-col gap-4 px-7 py-6"
    >
      <h2 id={titleId} className="text-lg leading-normal font-bold">
        공지를 올릴까요?
      </h2>
      <p className="text-sm leading-normal">
        모든 사용자 홈에 바로 올라가고, 누르면 이렇게 보여요.
      </p>
      <div className="flex max-h-[50vh] flex-col gap-4 overflow-y-auto rounded-xl border border-frame-line px-7 py-6 shadow-panel">
        <NoticeDetailView {...notice} createdAt={createdAt} headingAs="h3" />
      </div>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onCancel}>
          취소
        </Button>
        <Button isLoading={isSubmitting} onClick={onConfirm}>
          올리기
        </Button>
      </div>
    </Modal>
  );
};

export default NoticePostConfirmDialog;
