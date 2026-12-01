import bellIcon from '@/assets/icons/bell.svg';
import Dropdown from '@/components/ui/Dropdown';
import DropdownDivider from '@/components/ui/DropdownDivider';
import { cn } from '@/lib/cn';
import { formatRelativeTime } from '@/lib/date';

export interface AppNotification {
  id: number;
  title: string;
  read: boolean;
  // ISO 시각
  createdAt: string;
}

interface NotificationMenuProps {
  // 최근 알림 (최신순)
  notifications: AppNotification[];
  // 안 읽은 알림 수 (목록에 없는 옛 알림까지 전체)
  unread: number;
  // 받은 시간을 '방금 · N분 전 · N시간 전 · M/D'로 보여 줄 기준
  now: string;
  // 누르면 읽음 처리하고 그 화면으로
  onOpen: (id: number) => void;
  onReadAll: () => void;
  // 새 알림 배너의 '알림 N'으로도 열리고 열리면 배너를 닫아서 바깥에서 관리
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  triggerClassName: string;
}

// 99 넘으면 '99+'
const formatUnread = (unread: number) => (unread > 99 ? '99+' : String(unread));

// 헤더 알림: 종 아이콘 + 안 읽은 수 배지 (Figma '헤더/알림') · 목록 · 모두 읽음
const NotificationMenu = ({
  notifications,
  unread,
  now,
  onOpen,
  onReadAll,
  isOpen,
  onOpenChange,
  triggerClassName,
}: NotificationMenuProps) => {
  return (
    <Dropdown
      align="right"
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      triggerLabel={unread > 0 ? `알림, 안 읽은 알림 ${unread}개` : '알림'}
      triggerClassName={triggerClassName}
      trigger={
        <>
          <img
            src={bellIcon}
            alt=""
            width={20}
            height={20}
            className="dark:invert"
          />
          {unread > 0 && (
            <span
              aria-hidden="true"
              className="absolute top-0.5 left-[17px] flex h-4 min-w-4 items-center justify-center rounded-full border-[1.5px] border-surface bg-danger px-1 text-[10px] leading-none font-semibold text-on-status"
            >
              {formatUnread(unread)}
            </span>
          )}
        </>
      }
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
                onClick={() => onOpen(item.id)}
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
                    {formatRelativeTime(item.createdAt, now)}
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
