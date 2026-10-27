import { cn } from '@/lib/cn';

interface PaginationProps {
  page: number; // 1부터 시작
  totalPages: number;
  onChange: (page: number) => void;
  className?: string;
}

const MAX_VISIBLE = 7;

// 7쪽 이하면 전부, 넘으면 처음 · 현재 주변 · 끝만 보이고 나머지는 '…'
const getPageItems = (page: number, totalPages: number) => {
  if (totalPages <= MAX_VISIBLE) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const start = Math.max(2, Math.min(page - 1, totalPages - 4));
  const end = Math.min(totalPages - 1, Math.max(page + 1, 5));
  const items: Array<number | 'ellipsis'> = [1];

  if (start > 2) items.push('ellipsis');
  for (let i = start; i <= end; i += 1) items.push(i);
  if (end < totalPages - 1) items.push('ellipsis');
  items.push(totalPages);

  return items;
};

const ITEM_CLASS =
  'inline-flex size-7 items-center justify-center rounded-md text-[13px] leading-normal';

const Pagination = ({
  page,
  totalPages,
  onChange,
  className,
}: PaginationProps) => {
  if (totalPages <= 1) return null;

  const navClass = cn(
    ITEM_CLASS,
    'cursor-pointer text-fg-sub hover:bg-secondary disabled:cursor-not-allowed disabled:text-fg-disabled disabled:hover:bg-transparent',
  );

  return (
    <nav
      aria-label="페이지"
      className={cn('flex items-center gap-1', className)}
    >
      <button
        type="button"
        aria-label="이전 페이지"
        disabled={page <= 1}
        onClick={() => onChange(page - 1)}
        className={navClass}
      >
        ‹
      </button>
      {getPageItems(page, totalPages).map((item, index) =>
        item === 'ellipsis' ? (
          <span
            key={`ellipsis-${index}`}
            aria-hidden="true"
            className={cn(ITEM_CLASS, 'text-fg-muted')}
          >
            …
          </span>
        ) : (
          <button
            key={item}
            type="button"
            aria-current={item === page ? 'page' : undefined}
            onClick={() => onChange(item)}
            className={cn(
              ITEM_CLASS,
              'cursor-pointer',
              item === page
                ? 'bg-dark font-medium text-white'
                : 'text-fg-sub hover:bg-secondary',
            )}
          >
            {item}
          </button>
        ),
      )}
      <button
        type="button"
        aria-label="다음 페이지"
        disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}
        className={navClass}
      >
        ›
      </button>
    </nav>
  );
};

export default Pagination;
