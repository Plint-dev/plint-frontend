import { useEffect, useRef, useState } from 'react';
import type { AnimationEvent } from 'react';
import { createPortal } from 'react-dom';

import notificationDot from '@/assets/icons/notification-dot.svg';
import { cn } from '@/lib/cn';
import { formatRelativeTime } from '@/lib/date';

import type { NotificationItem } from '@/features/notification/types';

// 한 번에 보이는 배너 수. 넘치면 제일 오래된 배너를 밀어내고 맨 아래 '알림 N'으로 셈 (종 목록에는 그대로)
const MAX_VISIBLE = 3;

interface Banner {
  item: NotificationItem;
  isLeaving: boolean;
}

interface NotificationBannersProps {
  // 폴링으로 받은 최근 알림 (없으면 아직 못 받음)
  items?: NotificationItem[];
  // 헤더 알림 목록이 열리면 배너는 모두 닫음 (같은 자리에 겹침)
  isMenuOpen: boolean;
  // 누르면 읽음 처리하고 그 화면으로
  onOpen: (id: number) => void;
  // '알림 N'을 누르면 종 알림 목록 열기
  onShowAll: () => void;
}

const maxId = (items: NotificationItem[], from = 0) =>
  items.reduce((max, item) => Math.max(max, item.notificationId), from);

// 열린 모달 바깥은 inert라 배너를 누를 수 없음 → 맨 위 모달 안에 렌더링 (ToastProvider와 같은 방식)
const getTopOpenDialog = () => {
  const dialogs = document.querySelectorAll<HTMLDialogElement>('dialog[open]');
  return dialogs[dialogs.length - 1] ?? null;
};

// 02k · 02l 새 알림 배너. 접속 뒤 새로 들어온 안 읽은 알림만, 5초 뒤 사라짐 (마우스 올리면 멈춤)
const NotificationBanners = ({
  items,
  isMenuOpen,
  onOpen,
  onShowAll,
}: NotificationBannersProps) => {
  const [banners, setBanners] = useState<Banner[]>([]);
  // 밀려나서 안 보이는 새 알림 id ('알림 N')
  const [pushedIds, setPushedIds] = useState<number[]>([]);
  // 처음 받은 목록에 있던 알림은 띄우지 않음 → 그때까지 본 가장 큰 id
  const [lastSeenId, setLastSeenId] = useState<number | null>(() =>
    items ? maxId(items) : null,
  );
  const [prevItems, setPrevItems] = useState(items);
  const [prevIsMenuOpen, setPrevIsMenuOpen] = useState(isMenuOpen);
  const [host, setHost] = useState<HTMLDialogElement | null>(getTopOpenDialog);
  const containerRef = useRef<HTMLDivElement>(null);

  // 새로 받은 목록에서 이전에 본 id보다 큰 안 읽은 알림을 위에 쌓음 (최신이 맨 위)
  if (items !== prevItems) {
    setPrevItems(items);
    if (items) {
      if (lastSeenId === null) {
        setLastSeenId(maxId(items));
      } else {
        const fresh = items
          .filter((item) => !item.read && item.notificationId > lastSeenId)
          .sort((a, b) => b.notificationId - a.notificationId);
        if (fresh.length > 0) {
          setLastSeenId(maxId(items, lastSeenId));
          const read = new Set(
            items
              .filter((item) => item.read)
              .map((item) => item.notificationId),
          );
          // 최신 3개만 남기고 그보다 오래된 배너는 사라지는 애니메이션으로 밀어냄
          let shownCount = 0;
          const pushed: number[] = [];
          setBanners(
            [
              ...fresh.map((item) => ({ item, isLeaving: false })),
              ...banners,
            ].map((banner) => {
              if (banner.isLeaving || read.has(banner.item.notificationId)) {
                return banner;
              }
              shownCount += 1;
              if (shownCount <= MAX_VISIBLE) return banner;
              pushed.push(banner.item.notificationId);
              return { ...banner, isLeaving: true };
            }),
          );
          if (pushed.length > 0) {
            setPushedIds((prev) => [...prev, ...pushed]);
          }
        }
      }
    }
  }

  if (isMenuOpen !== prevIsMenuOpen) {
    setPrevIsMenuOpen(isMenuOpen);
    if (isMenuOpen) {
      setBanners([]);
      setPushedIds([]);
    }
  }

  // 종 목록 등에서 읽은 알림은 배너도 닫음
  const readIds = new Set(
    (items ?? [])
      .filter((item) => item.read)
      .map((item) => item.notificationId),
  );

  const close = (id: number) =>
    setBanners((prev) =>
      prev.map((banner) =>
        banner.item.notificationId === id
          ? { ...banner, isLeaving: true }
          : banner,
      ),
    );
  const remove = (id: number) =>
    setBanners((prev) =>
      prev.filter((banner) => banner.item.notificationId !== id),
    );

  // 배너가 떠 있는 중에 모달이 열리거나 닫혀도 렌더링 위치를 따라감
  useEffect(() => {
    const observer = new MutationObserver(() => setHost(getTopOpenDialog()));
    observer.observe(document.body, {
      subtree: true,
      childList: true,
      attributeFilter: ['open'],
    });
    return () => observer.disconnect();
  }, []);

  // 모달보다 위에 보이도록 popover 맨 위 레이어에 띄움. 배너가 바뀔 때마다 다시 열어 맨 앞으로
  const bannerKey = banners
    .map((banner) => banner.item.notificationId)
    .join(',');
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    if (!container.isConnected) {
      setHost(getTopOpenDialog());
      return;
    }
    if (container.matches(':popover-open')) container.hidePopover();
    container.showPopover();
  }, [bannerKey, host]);

  // 읽은 알림은 빼고 셈 (0이면 줄 없음)
  const pushedCount = pushedIds.filter((id) => !readIds.has(id)).length;
  const now = new Date().toISOString();

  return createPortal(
    <div
      ref={containerRef}
      popover="manual"
      role="status"
      aria-live="polite"
      className="inset-auto top-[68px] right-8 m-0 flex max-w-[calc(100vw-32px)] flex-col items-end gap-2 overflow-visible border-0 bg-transparent p-0"
    >
      {banners.map(({ item, isLeaving }) => {
        const id = item.notificationId;
        const leaving = isLeaving || readIds.has(id);
        // 어느 프로젝트(팀 알림이면 팀) 알림인지
        const placeName = item.projectName ?? item.teamName;
        const time = formatRelativeTime(item.createdAt, now);

        return (
          <div
            key={id}
            onAnimationEnd={(event: AnimationEvent<HTMLDivElement>) => {
              // 남은 시간 막대의 끝은 따로 받음
              if (event.target === event.currentTarget && leaving) remove(id);
            }}
            className={cn(
              'group relative flex w-[360px] max-w-full items-start gap-3 overflow-hidden rounded-[10px] border border-frame-line bg-surface py-3.5 pr-3 pl-4 shadow-banner has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary',
              leaving
                ? 'pointer-events-none animate-banner-out motion-reduce:animate-banner-fade-out'
                : 'animate-banner-in motion-reduce:animate-banner-fade-in',
            )}
          >
            <img
              src={notificationDot}
              alt=""
              width={8}
              height={15}
              className="shrink-0 dark:brightness-200"
            />
            <button
              type="button"
              onClick={() => {
                close(id);
                onOpen(id);
              }}
              className="flex min-w-0 flex-1 cursor-pointer flex-col gap-1 text-left leading-normal outline-none after:absolute after:inset-0"
            >
              <span className="text-[13px] font-medium break-words text-fg">
                {item.title}
              </span>
              <span className="text-xs text-fg-sub">
                {placeName ? `${placeName} · ${time}` : time}
              </span>
            </button>
            <button
              type="button"
              aria-label="알림 배너 닫기"
              onClick={() => close(id)}
              className="relative flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-md text-xs text-fg-sub outline-none hover:bg-secondary focus-visible:bg-secondary"
            >
              ✕
            </button>
            {!leaving && (
              <span
                aria-hidden="true"
                onAnimationEnd={(event) => {
                  event.stopPropagation();
                  close(id);
                }}
                className="absolute inset-x-0 bottom-0 h-0.5 origin-left animate-banner-timer bg-primary/35 group-focus-within:[animation-play-state:paused] group-hover:[animation-play-state:paused]"
              />
            )}
          </div>
        );
      })}
      {pushedCount > 0 && (
        <button
          type="button"
          aria-label={`밀려난 새 알림 ${pushedCount}개, 알림 목록 열기`}
          onClick={onShowAll}
          className="w-[360px] max-w-full cursor-pointer rounded-[10px] border border-frame-line bg-surface py-2.5 text-xs leading-normal font-medium text-fg-sub shadow-banner-more hover:bg-subtle focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          알림 {pushedCount}
        </button>
      )}
    </div>,
    // 모달이 열린 채로 DOM에서 빠지면 open 속성 변화가 없어 감지 못 함 → body로
    host?.isConnected ? host : document.body,
  );
};

export default NotificationBanners;
