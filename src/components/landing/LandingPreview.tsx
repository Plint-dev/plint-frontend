import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

// 랜딩 기능 소개 옆 미리보기. 문구 · 숫자는 시안 예시 그대로 (확정 문구는 기획 확인 후)

interface IssuePreviewItem {
  badge: string;
  title: string;
  desc: string;
  meta: string;
}

const ISSUES: IssuePreviewItem[] = [
  {
    badge: '↔',
    title: '가입 30초 안에 끝내기 ↔ 2단계 인증 필수',
    desc: '2단계 인증을 넣으면 30초 안에 끝내기 어려워요.',
    meta: '서로 맞지 않음 · 심각도 높음',
  },
  {
    badge: '?',
    title: '“적절한 시점”이 언제인지 정해지지 않았어요',
    desc: '보내는 시점이 사람마다 다르게 읽혀요.',
    meta: '애매함 · 3. 알림',
  },
  {
    badge: '!',
    title: '결제 실패 처리가 빠졌어요',
    desc: '결제가 실패하면 무엇을 보여 줄지 정해야 해요.',
    meta: '빠진 내용 · 4. 결제',
  },
];

const Panel = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <div
    aria-hidden="true"
    className={cn(
      'flex min-w-0 flex-1 flex-col items-center rounded-[20px] bg-secondary p-6 lg:p-10',
      className,
    )}
  >
    {children}
  </div>
);

const Chip = ({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) => (
  <span
    className={cn(
      'shrink-0 rounded px-2 py-0.5 leading-normal font-semibold',
      className,
    )}
  >
    {children}
  </span>
);

// 01 AI가 찾은 이슈 카드
export const IssuePreview = () => (
  <Panel className="gap-3">
    {ISSUES.map((issue) => (
      <div
        key={issue.title}
        className="flex w-full max-w-[440px] items-start gap-3 rounded-lg border border-line bg-surface px-4 py-3.5 shadow-[0_4px_8px_rgb(0_0_0/0.06)]"
      >
        <Chip className="px-[7px] text-[13px] text-warning bg-warning-soft">
          {issue.badge}
        </Chip>
        <div className="flex min-w-0 flex-1 flex-col gap-1 leading-normal">
          <p className="text-sm font-semibold text-fg">{issue.title}</p>
          <p className="text-[13px] text-fg-sub">{issue.desc}</p>
          <p className="text-xs text-fg-sub">{issue.meta}</p>
        </div>
      </div>
    ))}
  </Panel>
);

// 02 의견을 모은 결정 카드
export const DecisionPreview = () => (
  <Panel>
    <div className="flex w-full max-w-[460px] flex-col gap-3 rounded-xl border border-line bg-surface px-6 py-[22px] leading-normal">
      <div className="flex items-center gap-2">
        <Chip className="px-1.5 text-xs text-fg-sub bg-secondary">I-04</Chip>
        <p className="text-base font-semibold text-fg">
          2단계 인증은 언제 요구할까요?
        </p>
      </div>
      <div className="flex items-center justify-between gap-3 rounded-lg bg-subtle px-4 py-3">
        <p className="text-sm text-fg">A. 가입할 때 필수</p>
        <p className="shrink-0 text-[13px] font-medium text-fg-sub">의견 1</p>
      </div>
      <div className="flex items-center justify-between gap-3 rounded-lg bg-success-soft px-4 py-3 text-success">
        <p className="text-sm font-semibold">B. 결제할 때만</p>
        <p className="shrink-0 text-[13px] font-medium">의견 3 · ✓ 결정</p>
      </div>
      <p className="text-[13px] text-fg-sub">
        결정 이유 · 가입 이탈을 줄이는 게 1차 오픈 목표라서
      </p>
    </div>
  </Panel>
);

// 03 결정 반영 → 기획서 새 버전 · 태스크 갱신
export const ReflectPreview = () => (
  <Panel>
    <div className="flex w-full max-w-[460px] flex-col gap-3.5 rounded-xl border border-line bg-surface px-6 py-[22px] text-sm leading-normal">
      <div className="flex flex-wrap items-center gap-2">
        <Chip className="text-[13px] text-fg-sub bg-secondary">v2</Chip>
        <span className="font-medium text-fg-sub">→</span>
        <Chip className="text-[13px] text-primary bg-primary-soft">v2.1</Chip>
        <span className="text-[13px] text-fg-sub">결정 I-04 반영</span>
      </div>
      <p className="text-fg-sub line-through">
        가입 시 2단계 인증을 필수로 한다.
      </p>
      <p className="font-medium text-success">
        → 2단계 인증은 결제할 때만 요구한다.
      </p>
      <hr className="border-line" />
      <TaskRow
        id="T-08"
        title="회원가입 폼 · 인증 단계 빼기"
        tag="변경"
        tagClass="text-warning bg-warning-soft"
      />
      <TaskRow
        id="T-12"
        title="결제 인증 화면 추가"
        tag="새로 생김"
        tagClass="text-primary bg-primary-soft"
      />
    </div>
  </Panel>
);

const TaskRow = ({
  id,
  title,
  tag,
  tagClass,
}: {
  id: string;
  title: string;
  tag: string;
  tagClass: string;
}) => (
  <div className="flex items-center gap-2.5">
    <span className="shrink-0 text-[13px] font-semibold text-fg-sub">{id}</span>
    <span className="min-w-0 flex-1 text-fg">{title}</span>
    <Chip className={cn('text-xs', tagClass)}>{tag}</Chip>
  </div>
);
