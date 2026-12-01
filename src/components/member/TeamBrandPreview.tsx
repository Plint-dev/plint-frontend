import { useId, useState } from 'react';
import type { ReactNode } from 'react';

import { MENU_GROUPS } from '@/components/layout/menu';
import SegmentedControl from '@/components/ui/SegmentedControl';
import { getScopedBrandCss } from '@/lib/brandColor';
import { cn } from '@/lib/cn';

interface TeamBrandPreviewProps {
  teamName: string;
  // 고르는 중인 로고까지 반영한 주소 (없으면 Plint)
  logoSrc: string | null;
  // 고르는 중인 회사 색상 (null이면 기본 색). 실제 화면에는 저장해야 반영됨
  color: string | null;
  // 수정 중이면 '미리 보기', 아니면 저장된 '현재 화면'
  isEditing: boolean;
}

// 가로가 세로의 이만큼보다 길면 글자 로고로 보고 팀 이름을 따로 쓰지 않음 (사이드바와 같게)
const WIDE_LOGO_RATIO = 2;

type PreviewTheme = 'light' | 'dark';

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

// 상단 바 화면 테마와 같은 해 · 달 아이콘
const THEME_OPTIONS: { value: PreviewTheme; label: string; icon: ReactNode }[] =
  [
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
  ];

const CARDS = [
  { title: '이번 주 이슈', count: 3 },
  { title: '프로젝트 이슈', count: 5 },
  { title: '내 요청', count: 2 },
];

// 15c 팀 정보 오른쪽: 로고 · 회사 색상이 팀원 화면 전체에 어떻게 보이는지 작게 보여 줌
// 사이드바와 같은 data-brand-sidebar 값을 써서 고르는 색이 바로 반영됨
const TeamBrandPreview = ({
  teamName,
  logoSrc,
  color,
  isEditing,
}: TeamBrandPreviewProps) => {
  const caption = isEditing ? '미리 보기' : '현재 화면';
  const previewId = useId();
  const [wideLogoSrc, setWideLogoSrc] = useState<string>();
  const [brokenLogoSrc, setBrokenLogoSrc] = useState<string>();
  const hasLogo = Boolean(logoSrc) && logoSrc !== brokenLogoSrc;
  const isWideLogo = hasLogo && wideLogoSrc === logoSrc;
  // 처음에는 지금 화면 테마로
  const [theme, setTheme] = useState<PreviewTheme>(() =>
    document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light',
  );

  return (
    <figure className="flex flex-col gap-4 rounded-2xl border border-line bg-subtle p-5">
      <div className="flex items-center justify-between gap-3">
        <figcaption className="text-[15px] leading-normal font-medium text-fg-sub">
          {caption}
        </figcaption>
        <SegmentedControl
          label={`${caption} 테마`}
          size="sm"
          options={THEME_OPTIONS}
          value={theme}
          onChange={setTheme}
        />
      </div>
      {/* data-theme: 이 안만 고른 테마 색으로. 회사 색상도 이 안에만 */}
      {color && (
        <style>
          {getScopedBrandCss(
            color,
            `[data-preview-id="${previewId}"][data-theme]`,
            theme,
          )}
        </style>
      )}
      <div
        aria-hidden="true"
        data-preview-id={previewId}
        data-theme={theme}
        className="flex aspect-[16/10] w-full overflow-hidden rounded-xl border border-line bg-surface text-fg shadow-menu select-none"
      >
        {/* 사이드바 */}
        <div
          data-brand-preview
          className="flex w-[26%] shrink-0 flex-col border-r border-sidebar-line bg-sidebar px-2.5 pt-4 text-fg"
        >
          <div className="mb-2.5 flex h-8 shrink-0 items-center gap-1.5 px-2 text-xs font-semibold">
            {hasLogo && logoSrc ? (
              <>
                <img
                  src={logoSrc}
                  alt=""
                  onLoad={(event) => {
                    const { naturalWidth, naturalHeight } = event.currentTarget;
                    if (naturalWidth > naturalHeight * WIDE_LOGO_RATIO) {
                      setWideLogoSrc(logoSrc);
                    }
                  }}
                  onError={() => setBrokenLogoSrc(logoSrc)}
                  className={cn(
                    'shrink-0 rounded bg-white object-contain p-0.5',
                    isWideLogo ? 'h-5 w-auto max-w-full' : 'size-6',
                  )}
                />
                {!isWideLogo && <span className="truncate">{teamName}</span>}
              </>
            ) : (
              'Plint'
            )}
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-hidden">
            {MENU_GROUPS.map((group, groupIndex) => (
              <div key={group.label ?? groupIndex} className="flex flex-col">
                {group.label && (
                  <span className="flex h-5 items-end px-2 text-[9px] font-medium text-fg-faint">
                    {group.label}
                  </span>
                )}
                {group.items.map((item) => (
                  <span
                    key={item.key}
                    className={cn(
                      'flex h-6 shrink-0 items-center truncate rounded-md px-2 text-[10px]',
                      item.key === 'home' &&
                        'bg-nav-active font-semibold text-[var(--nav-active-fg,var(--color-fg))]',
                    )}
                  >
                    {item.label}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* 상단 바와 홈 */}
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex h-10 shrink-0 items-center gap-2 border-b border-frame-line px-4 text-[10px]">
            <span className="truncate font-semibold">{teamName}</span>
            <span className="text-fg-faint">/</span>
            <span className="truncate text-fg-sub">첫 프로젝트</span>
            <span className="ml-auto size-4 rounded-full bg-avatar" />
          </div>
          <div className="flex min-h-0 flex-1 flex-col gap-3 bg-page p-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">홈</span>
              <span className="flex h-6 items-center rounded-md bg-primary-fill px-2.5 text-[10px] font-semibold text-on-primary-fill">
                기획서 올리기
              </span>
            </div>
            <div className="rounded-lg bg-primary-soft px-3 py-2 text-[10px] leading-normal">
              <span className="font-semibold text-primary">오늘 마감</span>
              <span className="text-fg-sub">
                {' '}
                · 결정이 필요한 이슈가 2개 있어요
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {CARDS.map((card) => (
                <div
                  key={card.title}
                  className="flex flex-col gap-1.5 rounded-lg border border-line bg-surface p-2.5"
                >
                  <span className="truncate text-[9px] text-fg-sub">
                    {card.title}
                  </span>
                  <span className="text-sm font-semibold">{card.count}</span>
                  <span className="text-[9px] font-medium text-primary">
                    자세히 보기
                  </span>
                </div>
              ))}
            </div>
            <div className="flex flex-1 flex-col gap-2 rounded-lg border border-line bg-surface p-2.5">
              <span className="h-2 w-1/3 rounded-full bg-secondary" />
              <span className="h-1.5 w-full rounded-full bg-subtle" />
              <span className="h-1.5 w-4/5 rounded-full bg-subtle" />
              <span className="h-1.5 w-3/5 rounded-full bg-subtle" />
            </div>
          </div>
        </div>
      </div>
    </figure>
  );
};

export default TeamBrandPreview;
