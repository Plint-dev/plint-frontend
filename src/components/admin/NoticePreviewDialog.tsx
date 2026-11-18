import { useId } from 'react';

import { DashboardCard } from '@/components/home/dashboard/DashboardCard';
import { NOTICE_AUTHOR } from '@/components/home/dashboard/noticeLabels';
import { NoticeListView } from '@/components/home/dashboard/NoticeView';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';

import type { NoticeListViewItem } from '@/components/home/dashboard/NoticeView';

interface NoticePreviewDialogProps {
  isOpen: boolean;
  items: NoticeListViewItem[];
  submitLabel: string;
  onClose: () => void;
  onSubmit: () => void;
}

// A2-1 미리보기: 사용자 홈 '관리자 공지' 칸 모양 그대로 (누를 수 없음)
const NoticePreviewDialog = ({
  isOpen,
  items,
  submitLabel,
  onClose,
  onSubmit,
}: NoticePreviewDialogProps) => {
  const titleId = useId();

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      labelledBy={titleId}
      className="flex flex-col gap-5 px-7 py-6"
    >
      <div className="flex items-center justify-between gap-4 leading-normal">
        <div className="flex flex-col gap-0.5">
          <h2 id={titleId} className="text-lg font-bold">
            미리보기
          </h2>
          <p className="text-[13px] text-fg-sub">
            사용자 홈의 &apos;관리자 공지&apos; 칸에 이렇게 보여요.
          </p>
        </div>
        <button
          type="button"
          aria-label="닫기"
          onClick={onClose}
          className="-m-2 flex size-9 cursor-pointer items-center justify-center rounded-md text-base text-fg-sub hover:bg-secondary"
        >
          ✕
        </button>
      </div>
      <DashboardCard
        title="관리자 공지"
        aside={
          <p className="shrink-0 text-xs leading-normal text-fg-sub">
            {NOTICE_AUTHOR}
          </p>
        }
        className="w-[500px] max-w-full flex-none"
      >
        <NoticeListView items={items} />
      </DashboardCard>
      <div className="flex justify-end gap-2">
        <Button variant="outline" onClick={onClose}>
          닫기
        </Button>
        <Button onClick={onSubmit}>{submitLabel}</Button>
      </div>
    </Modal>
  );
};

export default NoticePreviewDialog;
