import { useId, useState } from 'react';

import bellIcon from '@/assets/icons/bell.svg';
import {
  DashboardCard,
  DashboardEmpty,
} from '@/components/home/dashboard/DashboardCard';
import { NOTICE_AUTHOR } from '@/components/home/dashboard/noticeLabels';
import {
  NoticeDetailView,
  NoticeListView,
} from '@/components/home/dashboard/NoticeView';
import Modal from '@/components/ui/Modal';
import { useNotice, useNotices } from '@/features/home/hooks';

// 02f 오른쪽 아래 · 관리자 공지 (칸 고정). 누르면 02g 상세 창
const NoticeCard = () => {
  const noticesQuery = useNotices();
  const [openId, setOpenId] = useState<number | null>(null);
  // 열면 서버가 그 공지만 읽음 처리(NOTICE-03)하고 목록(N 표시)을 다시 받음
  const noticeQuery = useNotice(openId);
  const titleId = useId();

  const items = noticesQuery.data?.items ?? [];
  const opened = noticeQuery.data;

  return (
    <DashboardCard
      title="관리자 공지"
      aside={
        <p className="shrink-0 text-xs leading-normal text-fg-sub">
          {NOTICE_AUTHOR}
        </p>
      }
    >
      {noticesQuery.isPending ? (
        <p className="px-1 py-4 text-[13px] leading-normal text-fg-sub">
          불러오는 중…
        </p>
      ) : items.length === 0 ? (
        <DashboardEmpty
          icon={bellIcon}
          title="새 공지가 없어요"
          description="서비스 점검이나 업데이트 소식이 생기면 알려 드릴게요"
        />
      ) : (
        <NoticeListView items={items} onOpen={setOpenId} />
      )}

      {/* 02g 공지 상세: 확인 버튼 없이 닫기(✕)만 */}
      <Modal
        isOpen={openId !== null}
        onClose={() => setOpenId(null)}
        labelledBy={titleId}
        className="flex w-[480px] flex-col gap-4 px-7 py-6"
      >
        {opened ? (
          <NoticeDetailView
            {...opened}
            titleId={titleId}
            onClose={() => setOpenId(null)}
          />
        ) : (
          <p
            id={titleId}
            className="py-6 text-center text-sm leading-normal text-fg-sub"
          >
            불러오는 중…
          </p>
        )}
      </Modal>
    </DashboardCard>
  );
};

export default NoticeCard;
