import {
  FEEDBACK_CATEGORY,
  FEEDBACK_SOURCE_LABEL,
} from '@/components/feedback/feedbackLabels';
import { cn } from '@/lib/cn';

import type { FeedbackItem } from '@/mocks/feedback';

interface FeedbackTableProps {
  items: FeedbackItem[];
  actionLabel: string;
  onAction: (item: FeedbackItem) => void;
}

const formatDate = (value: string) =>
  `${value.slice(5, 7)}/${value.slice(8, 10)}`;

// 피드백 목록: 내용 · 분류 · 출처 · 날짜 · 이슈로 올리기
const FeedbackTable = ({
  items,
  actionLabel,
  onAction,
}: FeedbackTableProps) => (
  <table className="w-full table-fixed text-[13px] leading-normal">
    <thead>
      <tr className="border-b border-line text-left text-xs text-fg-sub">
        <th scope="col" className="px-4 py-3 font-normal">
          내용
        </th>
        <th scope="col" className="w-16 py-3 font-normal">
          분류
        </th>
        <th scope="col" className="w-[84px] py-3 font-normal">
          출처
        </th>
        <th scope="col" className="w-16 py-3 font-normal">
          날짜
        </th>
        <th scope="col" className="w-[132px] py-3">
          <span className="sr-only">할 일</span>
        </th>
      </tr>
    </thead>
    <tbody>
      {items.map((item) => {
        const category = FEEDBACK_CATEGORY[item.category];
        return (
          <tr key={item.id} className="border-b border-line">
            <td className="truncate px-4 py-3.5" title={item.content}>
              {item.content}
            </td>
            <td className="py-3.5">
              <span
                className={cn(
                  'flex items-center gap-1.5 text-xs font-medium',
                  category.textClass,
                )}
              >
                <span
                  aria-hidden="true"
                  className={cn('size-1.5 rounded-full', category.dotClass)}
                />
                {category.label}
              </span>
            </td>
            <td className="py-3.5">{FEEDBACK_SOURCE_LABEL[item.source]}</td>
            <td className="py-3.5">{formatDate(item.receivedAt)}</td>
            <td className="py-3.5 pr-4 text-right">
              <button
                type="button"
                onClick={() => onAction(item)}
                className="cursor-pointer font-medium text-primary"
              >
                {actionLabel}
              </button>
            </td>
          </tr>
        );
      })}
    </tbody>
  </table>
);

export default FeedbackTable;
