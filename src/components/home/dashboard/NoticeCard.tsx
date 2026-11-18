import { useId, useState } from 'react';

import bellIcon from '@/assets/icons/bell.svg';
import {
  DashboardCard,
  DashboardEmpty,
  KindChip,
} from '@/components/home/dashboard/DashboardCard';
import Modal from '@/components/ui/Modal';
import { cn } from '@/lib/cn';

import type { HomeNotice, NoticeCategory } from '@/mocks/dashboard';

const CATEGORY: Record<NoticeCategory, { label: string; className: string }> = {
  MAINTENANCE: { label: '점검', className: 'bg-danger-soft text-danger' },
  UPDATE: { label: '업데이트', className: 'bg-primary-soft text-primary' },
  INFO: { label: '안내', className: 'bg-success-soft text-success' },
};

// N 표시: 읽지 않았고 올린 지 7일 이내인 공지
const NEW_DAYS = 7;
const DAY_MS = 24 * 60 * 60 * 1000;

const isNew = (notice: HomeNotice, now: number) =>
  !notice.isRead &&
  now - new Date(notice.postedAt).getTime() < NEW_DAYS * DAY_MS;

// 2026-11-16 → 11/16
const shortDate = (date: string) => date.slice(5).replace('-', '/');

interface NoticeCardProps {
  notices: HomeNotice[];
}

// 02f 오른쪽 아래 · 관리자 공지 (칸 고정). 누르면 02g 상세 창
const NoticeCard = ({ notices: initialNotices }: NoticeCardProps) => {
  // TODO: 공지별 읽음 API 연결 전까지 화면에서만 읽음 처리
  const [notices, setNotices] = useState(initialNotices);
  const [openId, setOpenId] = useState<number | null>(null);
  const [now] = useState(() => Date.now());
  const titleId = useId();
  const opened = notices.find((notice) => notice.id === openId);

  const open = (id: number) => {
    setOpenId(id);
    setNotices((prev) =>
      prev.map((notice) =>
        notice.id === id ? { ...notice, isRead: true } : notice,
      ),
    );
  };

  return (
    <DashboardCard
      title="관리자 공지"
      aside={
        <p className="shrink-0 text-xs leading-normal text-fg-sub">
          Plint 운영팀
        </p>
      }
    >
      {notices.length === 0 ? (
        <DashboardEmpty
          icon={bellIcon}
          title="새 공지가 없어요"
          description="서비스 점검이나 업데이트 소식이 생기면 알려 드릴게요"
        />
      ) : (
        <ul className="flex flex-col overflow-hidden rounded-lg bg-surface">
          {notices.map((notice) => {
            const hasNew = isNew(notice, now);
            return (
              <li
                key={notice.id}
                className="border-frame-line [&:not(:first-child)]:border-t"
              >
                <button
                  type="button"
                  onClick={() => open(notice.id)}
                  className="flex w-full cursor-pointer items-center gap-3 px-4 py-3.5 text-left leading-normal hover:bg-subtle"
                >
                  <KindChip {...CATEGORY[notice.category]} />
                  <span
                    className={cn(
                      'min-w-0 flex-1 truncate text-sm',
                      hasNew && 'font-semibold',
                    )}
                  >
                    {notice.title}
                  </span>
                  {hasNew && (
                    <span className="shrink-0 rounded-full bg-danger-soft px-[5px] text-[10px] font-bold text-danger">
                      N<span className="sr-only">새 공지</span>
                    </span>
                  )}
                  <span className="shrink-0 text-xs text-fg-sub">
                    {shortDate(notice.postedAt)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {/* 02g 공지 상세: 확인 버튼 없이 닫기(✕)만 */}
      <Modal
        isOpen={opened !== undefined}
        onClose={() => setOpenId(null)}
        labelledBy={titleId}
        className="flex w-[480px] flex-col gap-4 px-7 py-6"
      >
        {opened && (
          <>
            <div className="flex items-center justify-between leading-normal">
              <div className="flex items-center gap-2">
                <KindChip {...CATEGORY[opened.category]} />
                <p className="text-xs text-fg-sub">
                  {opened.author} · {shortDate(opened.postedAt)}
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
            <p className="text-sm leading-[1.7]">{opened.body}</p>
            {opened.details.length > 0 && (
              <dl className="flex flex-col gap-1.5 rounded-lg bg-subtle px-4 py-3 text-[13px] leading-normal">
                {opened.details.map((detail) => (
                  <div key={detail.label} className="flex gap-3">
                    <dt className="w-16 shrink-0 font-medium text-fg-sub">
                      {detail.label}
                    </dt>
                    <dd>{detail.value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </>
        )}
      </Modal>
    </DashboardCard>
  );
};

export default NoticeCard;
