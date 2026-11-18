import { useId, useState } from 'react';

import bellIcon from '@/assets/icons/bell.svg';
import {
  DashboardCard,
  DashboardEmpty,
  KindChip,
} from '@/components/home/dashboard/DashboardCard';
import Modal from '@/components/ui/Modal';
import { useNotice, useNotices } from '@/features/home/hooks';
import { cn } from '@/lib/cn';
import { formatMonthDay, toSeoulDate } from '@/lib/date';

import type { NoticeKind } from '@/features/home/types';

const KIND: Record<NoticeKind, { label: string; className: string }> = {
  MAINTENANCE: { label: '점검', className: 'bg-danger-soft text-danger' },
  UPDATE: { label: '업데이트', className: 'bg-primary-soft text-primary' },
  NOTICE: { label: '안내', className: 'bg-success-soft text-success' },
};

const NOTICE_AUTHOR = 'Plint 운영팀';

// 2026-11-16T.. → 11/16 (서울 기준)
const shortDate = (dateTime: string) => formatMonthDay(toSeoulDate(dateTime));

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
        <ul className="flex flex-col overflow-hidden rounded-lg bg-surface">
          {items.map((notice) => (
            <li
              key={notice.noticeId}
              className="border-frame-line [&:not(:first-child)]:border-t"
            >
              <button
                type="button"
                onClick={() => setOpenId(notice.noticeId)}
                className="flex w-full cursor-pointer items-center gap-3 px-4 py-3.5 text-left leading-normal hover:bg-subtle"
              >
                <KindChip {...KIND[notice.kind]} />
                <span
                  className={cn(
                    'min-w-0 flex-1 truncate text-sm',
                    notice.isNew && 'font-semibold',
                  )}
                >
                  {notice.title}
                </span>
                {notice.isNew && (
                  <span className="shrink-0 rounded-full bg-danger-soft px-[5px] text-[10px] font-bold text-danger">
                    N<span className="sr-only">새 공지</span>
                  </span>
                )}
                <span className="shrink-0 text-xs text-fg-sub">
                  {shortDate(notice.createdAt)}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}

      {/* 02g 공지 상세: 확인 버튼 없이 닫기(✕)만 */}
      <Modal
        isOpen={openId !== null}
        onClose={() => setOpenId(null)}
        labelledBy={titleId}
        className="flex w-[480px] flex-col gap-4 px-7 py-6"
      >
        {opened ? (
          <>
            <div className="flex items-center justify-between leading-normal">
              <div className="flex items-center gap-2">
                <KindChip {...KIND[opened.kind]} />
                <p className="text-xs text-fg-sub">
                  {NOTICE_AUTHOR} · {shortDate(opened.createdAt)}
                </p>
              </div>
              <button
                type="button"
                aria-label="닫기"
                onClick={() => setOpenId(null)}
                className="-m-2 flex size-9 cursor-pointer items-center justify-center rounded-md text-base text-fg-sub hover:bg-secondary"
              >
                ✕
              </button>
            </div>
            <h2 id={titleId} className="text-xl leading-normal font-bold">
              {opened.title}
            </h2>
            <p className="text-sm leading-[1.7] whitespace-pre-wrap">
              {opened.content}
            </p>
          </>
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
