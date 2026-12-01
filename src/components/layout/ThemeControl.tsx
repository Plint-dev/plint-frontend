import type { ReactNode } from 'react';

import SegmentedControl from '@/components/ui/SegmentedControl';
import { useThemeStore } from '@/store/themeStore';

import type { Theme } from '@/store/themeStore';

// 글자색을 따라가는 선 아이콘
const ThemeIcon = ({ children }: { children: ReactNode }) => (
  <svg
    aria-hidden="true"
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    {children}
  </svg>
);

const THEME_OPTIONS: { value: Theme; label: string; icon: ReactNode }[] = [
  {
    value: 'light',
    label: '라이트',
    icon: (
      <ThemeIcon>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </ThemeIcon>
    ),
  },
  {
    value: 'dark',
    label: '다크',
    icon: (
      <ThemeIcon>
        <path d="M20.5 14.5A8.5 8.5 0 0 1 9.5 3.5a8.5 8.5 0 1 0 11 11Z" />
      </ThemeIcon>
    ),
  },
  {
    value: 'system',
    label: '시스템',
    icon: (
      <ThemeIcon>
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M12 16v4M8 20h8" />
      </ThemeIcon>
    ),
  },
];

// 상단 바 사용자 메뉴의 화면 테마 (바로 적용, 이 브라우저에 저장)
const ThemeControl = () => {
  const theme = useThemeStore((state) => state.theme);
  const setTheme = useThemeStore((state) => state.setTheme);

  return (
    <div className="flex flex-col gap-1.5 px-2.5 py-2">
      <p className="text-xs leading-normal text-fg-sub">화면 테마</p>
      {/* 여러 테마를 눌러 비교할 수 있게 메뉴를 닫지 않음 */}
      <div onClick={(event) => event.stopPropagation()}>
        <SegmentedControl
          label="화면 테마"
          size="sm"
          options={THEME_OPTIONS}
          value={theme}
          onChange={setTheme}
          isFull
        />
      </div>
    </div>
  );
};

export default ThemeControl;
