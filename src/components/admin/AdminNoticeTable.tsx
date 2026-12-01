import AdminNoticeKindChip from '@/components/admin/AdminNoticeKindChip';
import { formatDotDate } from '@/components/admin/adminNoticeLabels';
import Dropdown from '@/components/ui/Dropdown';
import DropdownDivider from '@/components/ui/DropdownDivider';
import DropdownItem from '@/components/ui/DropdownItem';
import Switch from '@/components/ui/Switch';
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
const ICON_BUTTON_CLASS =
  'flex size-8 cursor-pointer items-center justify-center rounded-md text-fg-sub hover:bg-secondary hover:text-fg focus-visible:outline-2 focus-visible:outline-primary aria-expanded:bg-secondary';

const MoreIcon = () => (
  <svg
    aria-hidden="true"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="currentColor"
  >
    <circle cx="5" cy="12" r="1.8" />
    <circle cx="12" cy="12" r="1.8" />
    <circle cx="19" cy="12" r="1.8" />
  </svg>
);

// A1 공지 표: 종류 · 제목 · 등록 날짜 · 보임(바로 켜고 끔) · ⋯(수정 · 삭제). 숨긴 공지는 흐리게 + '숨김'
const AdminNoticeTable = ({
  notices,
  onEdit,
  onToggleHidden,
  onDelete,
}: AdminNoticeTableProps) => (
  // 펼친 메뉴가 잘리지 않게 overflow-hidden 없이
  <div className="rounded-lg bg-subtle">
    <table className="w-full table-fixed border-collapse text-left">
      <colgroup>
        <col className="w-37" />
        <col />
        <col className="w-34" />
        <col className="w-20" />
        <col className="w-16" />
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
          <th scope="col" className={cn(HEAD_CLASS, 'px-2 text-center')}>
            보임
          </th>
          <th scope="col" className={cn(HEAD_CLASS, 'pr-5 pl-2')}>
            <span className="sr-only">더 보기</span>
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
            <td className={cn(CELL_CLASS, 'px-2')}>
              <div className="flex justify-center">
                <Switch
                  checked={!notice.hidden}
                  label={`${notice.title} 사용자에게 보이기`}
                  onChange={() => onToggleHidden(notice)}
                />
              </div>
            </td>
            <td className={cn(CELL_CLASS, 'pr-5 pl-2')}>
              <div className="flex justify-center">
                <Dropdown
                  align="right"
                  triggerLabel={`${notice.title} 더 보기`}
                  triggerClassName={ICON_BUTTON_CLASS}
                  trigger={<MoreIcon />}
                >
                  <DropdownItem onClick={() => onEdit(notice)}>
                    수정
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
