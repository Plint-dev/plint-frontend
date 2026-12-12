import type { ReactNode } from 'react';

import Reveal from '@/components/landing/Reveal';

// 랜딩 사용 가이드 카드 3장. Figma '랜딩 시안' · 랜딩 J (H + 사용 가이드)
// href가 비어 있으면 링크 대신 '곧 공개돼요'를 보여 준다 (가이드 링크 확정 전)

interface Guide {
  tag: string;
  title: string;
  desc: string;
  meta: string;
  href?: string;
  thumb: ReactNode;
}

const Bar = ({ className }: { className: string }) => (
  <span className={`block h-2 rounded-[3px] ${className}`} />
);

// 화면 버전: 작은 앱 화면
const ScreenThumb = () => (
  <div className="flex w-full flex-col gap-2 rounded-lg bg-surface p-3">
    <div className="flex gap-1">
      {[0, 1, 2].map((i) => (
        <span key={i} className="size-1.5 rounded-full bg-secondary" />
      ))}
    </div>
    <div className="flex gap-2">
      <span className="h-[72px] w-12 shrink-0 rounded bg-secondary" />
      <div className="flex flex-1 flex-col gap-1.5">
        <span className="block h-2.5 w-24 rounded-[3px] bg-primary/85" />
        <Bar className="w-full bg-secondary" />
        <Bar className="w-3/5 bg-secondary" />
        <Bar className="w-2/3 bg-secondary" />
      </div>
    </div>
  </div>
);

// 작성 가이드: 기획서 한 장
const DocThumb = () => (
  <div className="flex w-full flex-col gap-2 rounded-lg bg-surface p-4">
    <span className="block h-2.5 w-[90px] rounded-[3px] bg-fg" />
    <Bar className="w-full bg-secondary" />
    <Bar className="w-4/5 bg-primary/35" />
    <Bar className="w-11/12 bg-secondary" />
    <Bar className="w-3/5 bg-secondary" />
  </div>
);

// 상세 버전: 번호 목록
const ListThumb = () => (
  <div className="flex w-full flex-col gap-2.5">
    {['01', '02', '03'].map((n) => (
      <div
        key={n}
        className="flex items-center gap-2.5 rounded-lg bg-surface px-3 py-2.5"
      >
        <span className="text-[11px] leading-normal font-semibold text-primary">
          {n}
        </span>
        <Bar className="flex-1 bg-secondary" />
      </div>
    ))}
  </div>
);

const GUIDES: Guide[] = [
  {
    tag: '작성 가이드',
    title: 'AI가 잘 읽는 기획서 쓰기',
    desc: '요구사항은 한 문장에 하나씩, 조건과 예외는 분명하게. 분석이 잘 되는 기획서 작성법을 알려 드려요.',
    meta: '기획서를 올리기 전에',
    href: '/guides/writing.pdf',
    thumb: <DocThumb />,
  },
  {
    tag: '화면 버전',
    title: '화면으로 보는 사용법',
    desc: '실제 화면을 따라가며 팀 만들기부터 기획서 올리기, 결정 반영까지 한 번에 훑어요.',
    meta: '처음 쓰는 분께',
    href: '/guides/screen.pdf',
    thumb: <ScreenThumb />,
  },
  {
    tag: '상세 버전',
    title: '기능별 상세 설명',
    desc: '직무별 권한부터 이슈, 결정, 버전, 태스크까지 기능마다 자세히 설명해요.',
    meta: '궁금한 기능이 있을 때',
    href: '/guides/detail.pdf',
    thumb: <ListThumb />,
  },
];

const LandingGuides = () => (
  <section
    id="guide"
    aria-labelledby="guide-title"
    className="scroll-mt-6 bg-page px-5 py-[120px] md:px-12 xl:px-24"
  >
    <div className="mx-auto flex max-w-[1248px] flex-col gap-12">
      <Reveal className="flex flex-col gap-4">
        <p className="text-[15px] leading-normal font-semibold text-primary">
          사용 가이드
        </p>
        <h2
          id="guide-title"
          className="text-[28px] leading-[1.35] font-bold tracking-[-0.015em] break-keep md:text-[34px]"
        >
          처음이라면 가이드부터 보세요
        </h2>
        <p className="text-base leading-normal text-fg-sub break-keep">
          빠르게 훑어보거나, 기획서 쓰는 법부터 익히거나, 기능 하나하나를 자세히
          볼 수 있어요.
        </p>
      </Reveal>

      <ul className="grid gap-6 lg:grid-cols-3">
        {GUIDES.map((guide, index) => (
          <li key={guide.tag} className="flex">
            <Reveal
              delay={index * 80}
              className="flex flex-1 flex-col gap-5 rounded-2xl bg-surface px-6 pt-6 pb-7"
            >
              <div
                aria-hidden="true"
                className="flex h-[180px] items-center rounded-xl bg-secondary p-7"
              >
                {guide.thumb}
              </div>
              <div className="flex flex-1 flex-col gap-2.5">
                <span className="self-start rounded-full bg-page px-2.5 py-0.5 text-xs leading-normal font-medium text-fg-sub">
                  {guide.tag}
                </span>
                <h3 className="text-[22px] leading-[1.4] font-bold tracking-[-0.01em] break-keep">
                  {guide.title}
                </h3>
                <p className="text-[15px] leading-[1.55] text-fg-sub break-keep">
                  {guide.desc}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 text-[13px] leading-normal">
                {/* 말풍선: 위쪽 꼬리 */}
                <span className="relative rounded-xl bg-page px-3 py-1.5 font-medium text-fg-sub">
                  {guide.meta}
                  <span
                    aria-hidden="true"
                    className="absolute -top-2 left-3 h-2 w-3.5 bg-page [clip-path:polygon(0_0,100%_100%,0_100%)]"
                  />
                </span>
                {guide.href ? (
                  <a
                    href={guide.href}
                    target="_blank"
                    rel="noreferrer"
                    className="text-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  >
                    가이드 보기 →
                    <span className="sr-only"> ({guide.title}, 새 창)</span>
                  </a>
                ) : (
                  <span className="text-sm font-medium text-fg-muted">
                    곧 공개돼요
                  </span>
                )}
              </div>
            </Reveal>
          </li>
        ))}
      </ul>
    </div>
  </section>
);

export default LandingGuides;
