import { cn } from '@/lib/cn';

// 상세 화면 제목 아래 한 줄의 이름표 + 값 한 칸 (이슈 · 태스크 상세)
// 바꿀 수 있으면 테두리 있는 버튼(META_TRIGGER), 아니면 글자만(META_FIELD + pl-0)
export const META_FIELD =
  'inline-flex h-8 items-center gap-2 rounded-md px-2.5 text-[13px] leading-none';
export const META_TRIGGER = cn(
  META_FIELD,
  'cursor-pointer border border-line bg-surface hover:border-border-strong hover:bg-subtle disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary',
);
export const META_LABEL = 'text-xs text-fg-sub';
