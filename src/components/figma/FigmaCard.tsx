import { Link } from 'react-router';

import { FIGMA_KIND_LABEL } from '@/components/figma/figmaLabels';
import { formatMonthDay, toSeoulDate } from '@/lib/date';

import type { FigmaLink } from '@/features/figma/types';

interface FigmaCardProps {
  link: FigmaLink;
}

// Figma 목록 카드: 위 미리보기(종류 표시) + 아래 이름 · 파일 이름 · 추가한 사람 · 날짜
// 미리보기를 못 받은 파일(공유가 막힘)은 안내 문구
const FigmaCard = ({ link }: FigmaCardProps) => {
  const subText =
    link.fileName && link.fileName !== link.name
      ? link.fileName
      : `${FIGMA_KIND_LABEL[link.kind]} 파일`;

  return (
    <Link
      to={`/figma/${link.figmaLinkId}`}
      className="group flex flex-col overflow-hidden rounded-xl border border-line bg-surface transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
    >
      <div className="relative flex h-[190px] items-center justify-center overflow-hidden border-b border-line bg-subtle">
        {link.thumbnailUrl ? (
          <>
            <img
              src={link.thumbnailUrl}
              alt=""
              loading="lazy"
              className="size-full object-cover"
            />
            <span className="absolute top-3 left-3 rounded-md border border-line bg-surface px-2 py-0.5 text-xs leading-normal font-medium text-fg">
              {FIGMA_KIND_LABEL[link.kind]}
            </span>
          </>
        ) : (
          <div className="flex flex-col items-center gap-1.5 px-6 text-center leading-normal">
            <p className="text-sm font-semibold">미리 볼 수 없어요</p>
            <p className="text-xs text-fg-sub">
              피그마에서 "링크가 있는 누구나 보기"로
              <br />
              공유하면 여기서 바로 보여요
            </p>
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 px-4 pt-4 pb-4 leading-normal">
        <p className="truncate text-[15px] font-semibold group-hover:underline">
          {link.name}
        </p>
        <p className="truncate text-[13px] text-fg-sub">{subText}</p>
        <p className="mt-auto pt-4 text-right text-xs text-fg-muted">
          {link.createdByName} · {formatMonthDay(toSeoulDate(link.createdAt))}
        </p>
      </div>
    </Link>
  );
};

export default FigmaCard;
