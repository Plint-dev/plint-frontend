import { KindChip } from '@/components/home/dashboard/DashboardCard';
import {
  NOTICE_AUTHOR,
  NOTICE_KIND,
  noticeShortDate,
} from '@/components/home/dashboard/noticeLabels';
import { cn } from '@/lib/cn';

import type { NoticeKind } from '@/features/home/types';

// 홈 '관리자 공지' 칸 · 상세 창의 표시 부분. 운영 콘솔 미리보기(A2-1 · A3)도 같은 모양으로 씀

export interface NoticeListViewItem {
  noticeId: number;
  kind: NoticeKind;
  title: string;
  createdAt: string;
  isNew: boolean;
}

interface NoticeListViewProps {
  items: NoticeListViewItem[];
  // 없으면 누를 수 없는 미리보기
  onOpen?: (noticeId: number) => void;
}

// 02f 공지 목록 (흰 상자 안 줄 목록)
export const NoticeListView = ({ items, onOpen }: NoticeListViewProps) => (
  <ul className="flex flex-col overflow-hidden rounded-lg bg-surface">
    {items.map((notice) => {
      const rowClass =
        'flex w-full items-center gap-3 px-4 py-3.5 text-left leading-normal';
      const row = (
        <>
          <KindChip {...NOTICE_KIND[notice.kind]} />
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
            {noticeShortDate(notice.createdAt)}
          </span>
        </>
      );

      return (
        <li
          key={notice.noticeId}
          className="border-frame-line [&:not(:first-child)]:border-t"
        >
          {onOpen ? (
            <button
              type="button"
              onClick={() => onOpen(notice.noticeId)}
              className={cn(rowClass, 'cursor-pointer hover:bg-subtle')}
            >
              {row}
            </button>
          ) : (
            <div className={rowClass}>{row}</div>
          )}
        </li>
      );
    })}
  </ul>
);

interface NoticeDetailViewProps {
  kind: NoticeKind;
  title: string;
  content: string;
  createdAt: string;
  titleId?: string;
  // 다른 창 안에 넣어 보여 줄 때는 h3
  headingAs?: 'h2' | 'h3';
  // 없으면 닫기(✕) 없이 (미리보기)
  onClose?: () => void;
}

// 02g 공지 상세 창 안쪽
export const NoticeDetailView = ({
  kind,
  title,
  content,
  createdAt,
  titleId,
  headingAs: Heading = 'h2',
  onClose,
}: NoticeDetailViewProps) => (
  <>
    <div className="flex items-center justify-between leading-normal">
      <div className="flex items-center gap-2">
        <KindChip {...NOTICE_KIND[kind]} />
        <p className="text-xs text-fg-sub">
          {NOTICE_AUTHOR} · {noticeShortDate(createdAt)}
        </p>
      </div>
      {onClose && (
        <button
          type="button"
          aria-label="닫기"
          onClick={onClose}
          className="-m-2 flex size-9 cursor-pointer items-center justify-center rounded-md text-base text-fg-sub hover:bg-secondary"
        >
          ✕
        </button>
      )}
    </div>
    <Heading
      id={titleId}
      className="text-xl leading-normal font-bold break-words"
    >
      {title}
    </Heading>
    <p className="text-sm leading-[1.7] break-words whitespace-pre-wrap">
      {content}
    </p>
  </>
);
