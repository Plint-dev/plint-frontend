import { useNavigate } from 'react-router';

import Dropdown from '@/components/ui/Dropdown';
import DropdownDivider from '@/components/ui/DropdownDivider';
import { cn } from '@/lib/cn';

import type { AppNotification } from '@/mocks/notification';

interface NotificationMenuProps {
  notifications: AppNotification[];
  // 받은 시간을 '방금 · N분 전 · N시간 전 · M/D'로 보여 줄 기준
  now: string;
  onRead: (id: number) => void;
  onReadAll: () => void;
  triggerClassName: string;
}

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const formatReceivedAt = (createdAt: string, now: string) => {
  const diff = new Date(now).getTime() - new Date(createdAt).getTime();
  if (diff < MINUTE) return '방금';
  if (diff < HOUR) return `${Math.floor(diff / MINUTE)}분 전`;
  if (diff < DAY) return `${Math.floor(diff / HOUR)}시간 전`;
  const date = new Date(createdAt);
  return `${date.getMonth() + 1}/${date.getDate()}`;
};

// 헤더 알림: 안 읽은 수 · 목록 · 모두 읽음 (Figma 시안 없음, 기존 드롭다운 모양)
const NotificationMenu = ({
  notifications,
  now,
  onRead,
  onReadAll,
  triggerClassName,
}: NotificationMenuProps) => {
  const navigate = useNavigate();
  const unread = notifications.filter((item) => !item.read).length;

  return (
    <Dropdown
      align="right"
      triggerLabel={unread > 0 ? `알림, 안 읽은 알림 ${unread}개` : '알림'}
      triggerClassName={triggerClassName}
      trigger={<span aria-hidden="true">알림{unread > 0 && ` ${unread}`}</span>}
    >
      <div className="flex w-[320px] items-center justify-between px-2.5 py-1.5">
        <span className="text-[13px] leading-normal font-semibold">알림</span>
        {unread > 0 && (
          <button
            type="button"
            onClick={onReadAll}
            className="cursor-pointer text-xs leading-normal font-medium text-primary"
          >
            모두 읽음
          </button>
        )}
      </div>
      <DropdownDivider />
      {notifications.length === 0 ? (
        <p className="px-2.5 py-6 text-center text-[13px] leading-normal text-fg-sub">
          아직 받은 알림이 없어요
        </p>
      ) : (
        <ul className="flex max-h-[360px] flex-col overflow-y-auto">
          {notifications.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  if (!item.read) onRead(item.id);
                  navigate(item.link);
                }}
                className="flex w-full cursor-pointer items-start gap-2.5 rounded-md px-2.5 py-2 text-left hover:bg-subtle focus-visible:outline-2 focus-visible:outline-primary"
              >
                <span
                  aria-hidden="true"
                  className={cn(
                    'mt-[7px] size-1.5 shrink-0 rounded-full',
                    item.read ? 'bg-transparent' : 'bg-primary',
                  )}
                />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span
                    className={cn(
                      'text-[13px] leading-normal',
                      item.read ? 'text-fg-sub' : 'font-medium text-fg',
                    )}
                  >
                    {!item.read && <span className="sr-only">안 읽음, </span>}
                    {item.title}
                  </span>
                  <span className="text-xs leading-normal text-fg-muted">
                    {formatReceivedAt(item.createdAt, now)}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dropdown>
  );
};

export default NotificationMenu;
