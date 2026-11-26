import { useEffect, useRef } from 'react';
import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

// 화면마다 원래 쓰던 줄 사이 간격을 그대로 (cn은 클래스를 합치지 않아 겹치는 클래스 대신 값으로 받음)
const GAP_CLASS = {
  1: 'gap-1',
  2: 'gap-2',
  3: 'gap-3',
  4: 'gap-4',
  5: 'gap-5',
  6: 'gap-6',
  8: 'gap-8',
} as const;

interface PageTopProps {
  gap?: keyof typeof GAP_CLASS;
  // 가운데 좁은 칸 화면(팀 찾기)에서 바탕 · 아래 선을 화면 양 끝까지 늘림. 옆에 사이드바가 없는 레이아웃에서만
  bleed?: boolean;
  // 맨 아래가 탭 줄이면 탭 바로 아래에서 끝내고 아래 선은 이 영역 선 하나만 (탭 자체 선은 Tabs hasLine={false})
  endsWithTabs?: boolean;
  children: ReactNode;
}

// 화면 윗부분 (제목 줄 + 바로 아래 필터 · 탭 · 버튼 줄). 상단 바 바로 아래에 붙고 본문만 스크롤 (원문 검토와 같은 모양)
// 여백은 레이아웃(또는 화면)이 정한 값(--page-x · --page-top · --page-sticky-top)을 따라 본문 여백을 덮어 끝까지 채움
// 오른쪽에 옆 패널이 붙는 화면은 --page-x-end로 오른쪽만 줄임
// z-[5]: 상단 바(z-10)보다 아래, 스크롤되는 본문보다 위. 모달 · 새 알림 배너는 맨 위 레이어라 상관없음
// 높이는 --page-top-height로 알려 줌 → 본문 옆에 붙어 따라오는 패널이 이 영역 아래에 붙게
const PageTop = ({
  gap = 4,
  bleed = false,
  endsWithTabs = false,
  children,
}: PageTopProps) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() =>
      root.style.setProperty(
        '--page-top-height',
        `${element.getBoundingClientRect().height}px`,
      ),
    );
    observer.observe(element);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--page-top-height');
    };
  }, []);

  return (
    <div
      ref={ref}
      className={cn(
        'sticky top-(--page-sticky-top) z-[5] mt-[calc(var(--page-top)*-1)] mr-[calc(var(--page-x-end,var(--page-x))*-1)] ml-[calc(var(--page-x)*-1)] flex flex-col bg-surface pt-(--page-top) pr-[var(--page-x-end,var(--page-x))] pl-(--page-x)',
        endsWithTabs ? 'pb-0' : 'pb-4',
        GAP_CLASS[gap],
        // 바탕은 뒤에 깐 막대(before)로 양옆까지 늘리고, 아래 선은 같은 너비의 1px 막대(after)로
        // clip-path로 자르면 이 영역 아래로 펼쳐지는 필터 목록까지 잘려서 쓰지 않음
        bleed
          ? 'before:absolute before:inset-y-0 before:inset-x-[-100vmax] before:-z-10 before:bg-surface after:absolute after:inset-x-[-100vmax] after:bottom-0 after:h-px after:bg-frame-line'
          : 'border-b border-frame-line',
      )}
    >
      {children}
    </div>
  );
};

export default PageTop;
