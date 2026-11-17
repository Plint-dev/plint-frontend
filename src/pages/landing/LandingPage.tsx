import type { MouseEvent, ReactNode } from 'react';
import { Link } from 'react-router';

import {
  DecisionPreview,
  IssuePreview,
  ReflectPreview,
} from '@/components/landing/LandingPreview';
import Reveal from '@/components/landing/Reveal';
import { cn } from '@/lib/cn';

// 로그인 전 소개 화면. Figma '랜딩 시안' · 랜딩 H (B 히어로 + A 기능 + F 파란 CTA)
// 화면 속 숫자 · 문구는 시안 예시 그대로 (확정 문구는 기획 확인 후)

const CTA_CLASS =
  'inline-flex items-center justify-center rounded-lg px-5 py-3 text-[15px] leading-normal font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2';

// 같은 화면 안 섹션으로 부드럽게 이동 (주소는 #id로 남겨 새로고침 · 공유 가능)
const scrollToSection = (event: MouseEvent<HTMLAnchorElement>) => {
  const id = event.currentTarget.hash.slice(1);
  const target = document.getElementById(id);
  if (!target) return;
  event.preventDefault();
  target.scrollIntoView({ behavior: 'smooth', block: 'start' });
  window.history.replaceState(window.history.state, '', `#${id}`);
};

interface Feature {
  id?: string;
  number: string;
  title: string;
  desc: string;
  preview: ReactNode;
  // 미리보기를 왼쪽에 (지그재그)
  isReversed?: boolean;
}

const FEATURES: Feature[] = [
  {
    number: '01',
    title: 'AI가 기획서를 읽고 문제를 찾아요',
    desc: '서로 부딪히는 요구사항, “적절한 시점”처럼 애매한 표현, 빠진 예외까지 문장 단위로 짚어 이슈로 만들어요.',
    preview: <IssuePreview />,
  },
  {
    number: '02',
    title: '의견을 모아 근거 있는 결정으로',
    desc: '필요한 팀원에게 의견을 요청하고, 선택지와 이유를 남겨 결정해요. 누가 왜 정했는지 언제든 다시 볼 수 있어요.',
    preview: <DecisionPreview />,
    isReversed: true,
  },
  {
    id: 'flow',
    number: '03',
    title: '결정은 기획서와 태스크까지 이어져요',
    desc: '결정을 반영하면 기획서 새 버전이 생기고, 바뀐 요구사항에 걸린 개발 태스크 갱신안을 바로 받아요.',
    preview: <ReflectPreview />,
  },
];

const LandingPage = () => {
  return (
    <div className="min-h-screen bg-surface text-fg">
      <header className="flex h-[72px] items-center justify-between px-5 leading-normal md:px-12">
        <Link to="/" className="text-xl font-bold">
          Plint
        </Link>
        <nav
          aria-label="주요 메뉴"
          className="flex items-center gap-5 text-sm font-medium md:gap-7"
        >
          <a
            href="#features"
            onClick={scrollToSection}
            className="hidden text-fg-sub sm:inline"
          >
            기능
          </a>
          <a
            href="#flow"
            onClick={scrollToSection}
            className="hidden text-fg-sub sm:inline"
          >
            흐름
          </a>
          <Link to="/find-team" className="text-fg-sub">
            팀 찾기
          </Link>
          <Link to="/login">로그인</Link>
        </nav>
      </header>

      <main>
        <section className="flex flex-col items-center gap-6 px-5 pt-24 pb-[72px] text-center">
          <p className="flex items-center gap-2 rounded-full border border-line bg-subtle py-1.5 pr-3.5 pl-1.5 leading-normal">
            <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-bold text-white">
              NEW
            </span>
            <span className="text-[13px] font-medium text-fg-sub">
              결정이 바뀌면 태스크도 같이 바뀌어요
            </span>
          </p>
          <h1 className="text-[36px] leading-[1.25] font-bold tracking-[-0.025em] break-keep md:text-[60px]">
            기획서에서 태스크까지,
            <br />한 번에 이어지는 기획 흐름
          </h1>
          <p className="text-base leading-normal text-fg-sub break-keep md:text-lg">
            흩어진 문서 · 회의 · 티켓 대신, 기획서 한 장에서 문제를 찾고
            결정하고 개발로 넘겨요.
          </p>
          <div className="flex gap-3">
            <Link
              to="/signup"
              className={cn(
                CTA_CLASS,
                'bg-primary text-white focus-visible:outline-primary',
              )}
            >
              무료로 시작하기
            </Link>
            <a
              href="#features"
              onClick={scrollToSection}
              className={cn(
                CTA_CLASS,
                'bg-secondary text-fg focus-visible:outline-primary',
              )}
            >
              둘러보기
            </a>
          </div>
        </section>

        <section
          id="features"
          aria-label="기능"
          className="mx-auto flex max-w-[1440px] flex-col gap-20 px-5 pt-10 pb-[120px] md:px-12 lg:gap-[120px] xl:px-24"
        >
          {FEATURES.map((feature) => (
            <div
              key={feature.number}
              id={feature.id}
              className={cn(
                'flex scroll-mt-6 flex-col gap-10 lg:items-center lg:gap-16 xl:gap-24',
                feature.isReversed ? 'lg:flex-row-reverse' : 'lg:flex-row',
              )}
            >
              <Reveal className="flex flex-col gap-4 lg:w-[460px] lg:shrink-0">
                <p className="text-[15px] leading-normal font-semibold text-primary">
                  {feature.number}
                </p>
                <h2 className="text-[28px] leading-[1.35] font-bold tracking-[-0.015em] break-keep md:text-[34px]">
                  {feature.title}
                </h2>
                <p className="text-base leading-normal text-fg-sub break-keep">
                  {feature.desc}
                </p>
              </Reveal>
              <Reveal delay={120} className="flex min-w-0 flex-1">
                {feature.preview}
              </Reveal>
            </div>
          ))}
        </section>

        {/* 마감 CTA: 화면 끝까지 꽉 찬 파란 박스 (모서리 각짐) */}
        <section className="flex flex-col items-center gap-5 bg-primary px-5 py-24 text-center text-white md:px-16">
          <h2 className="text-[28px] leading-normal font-bold tracking-[-0.015em] break-keep md:text-[36px]">
            기획서 한 장으로 시작해 보세요
          </h2>
          <p className="text-base leading-normal break-keep opacity-80">
            팀을 만들고 기획서를 올리면 첫 분석까지 몇 분이면 끝나요.
          </p>
          <Link
            to="/signup"
            className={cn(
              CTA_CLASS,
              'bg-surface text-fg focus-visible:outline-white',
            )}
          >
            무료로 시작하기
          </Link>
        </section>
      </main>
    </div>
  );
};

export default LandingPage;
