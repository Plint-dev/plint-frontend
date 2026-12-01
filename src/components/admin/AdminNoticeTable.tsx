import chevronDownIcon from '@/assets/icons/chevron-down.svg';
import AdminNoticeKindChip from '@/components/admin/AdminNoticeKindChip';
import { formatDotDate } from '@/components/admin/adminNoticeLabels';
import Dropdown from '@/components/ui/Dropdown';
import DropdownDivider from '@/components/ui/DropdownDivider';
import DropdownItem from '@/components/ui/DropdownItem';
import { cn } from '@/lib/cn';

import type { AdminNoticeItem } from '@/features/admin/types';

interface AdminNoticeTableProps {
  notices: AdminNoticeItem[];
  onEdit: (notice: AdminNoticeItem) => void;
  onToggleHidden: (notice: AdminNoticeItem) => void;
  onDelete: (notice: AdminNoticeItem) => void;
}

const HEAD_CLASS = 'py-2.5 text-xs leading-normal font-medium text-fg-sub';
const CELL_CLASS = 'py-[11px] leading-normal';

// A1 공지 표: 종류 · 제목 · 등록 날짜 · 편집. 숨긴 공지는 흐리게 + '숨김'
const AdminNoticeTable = ({
  notices,
  onEdit,
  onToggleHidden,
  onDelete,
}: AdminNoticeTableProps) => (
  // 펼친 편집 메뉴가 잘리지 않게 overflow-hidden 없이
  <div className="rounded-lg bg-subtle">
    <table className="w-full table-fixed border-collapse text-left">
      <colgroup>
        <col className="w-37" />
        <col />
        <col className="w-34" />
        <col className="w-27" />
      </colgroup>
      <thead>
        <tr>
          <th scope="col" className={cn(HEAD_CLASS, 'pr-2 pl-5')}>
            종류
          </th>
          <th scope="col" className={cn(HEAD_CLASS, 'px-2')}>
            제목
          </th>
          <th scope="col" className={cn(HEAD_CLASS, 'px-2')}>
            등록 날짜
          </th>
          <th scope="col" className={cn(HEAD_CLASS, 'pr-5 pl-2 text-center')}>
            편집
          </th>
        </tr>
      </thead>
      <tbody>
        {notices.map((notice) => (
          <tr key={notice.noticeId} className="border-t border-frame-line">
            <td
              className={cn(
                CELL_CLASS,
                'pr-2 pl-5',
                notice.hidden && 'opacity-50',
              )}
            >
              <AdminNoticeKindChip kind={notice.kind} />
            </td>
            <td className={cn(CELL_CLASS, 'px-2')}>
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={cn(
                    'min-w-0 flex-1 truncate text-sm font-medium',
                    notice.hidden && 'text-fg-sub',
                  )}
                >
                  {notice.title}
                </span>
                {notice.hidden && (
                  <span className="shrink-0 rounded bg-admin-active px-1.5 py-px text-[11px] font-medium text-fg-sub">
                    숨김
                  </span>
                )}
              </div>
            </td>
            <td className={cn(CELL_CLASS, 'px-2 text-[13px] text-fg-sub')}>
              {formatDotDate(notice.createdAt)}
            </td>
            <td className={cn(CELL_CLASS, 'pr-5 pl-2')}>
              <div className="flex justify-center">
                <Dropdown
                  align="right"
                  triggerLabel={`${notice.title} 편집`}
                  triggerClassName="flex cursor-pointer items-center gap-1 rounded-md border border-frame-line bg-surface py-[5px] pr-2 pl-3 text-xs leading-normal font-medium hover:bg-subtle focus-visible:outline-2 focus-visible:outline-primary aria-expanded:bg-subtle"
                  trigger={
                    <>
                      편집
                      <img
                        src={chevronDownIcon}
                        className="dark:invert"
                        alt=""
                        width={12}
                        height={12}
                      />
                    </>
                  }
                >
                  <DropdownItem onClick={() => onEdit(notice)}>
                    수정
                  </DropdownItem>
                  <DropdownItem onClick={() => onToggleHidden(notice)}>
                    {notice.hidden ? '숨김 해제' : '숨기기'}
                  </DropdownItem>
                  <DropdownDivider />
                  <DropdownItem tone="danger" onClick={() => onDelete(notice)}>
                    삭제
                  </DropdownItem>
                </Dropdown>
              </div>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export default AdminNoticeTable;
