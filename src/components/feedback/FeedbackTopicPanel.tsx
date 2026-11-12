import { cn } from '@/lib/cn';

import type { FeedbackTopic } from '@/features/feedback/types';

interface FeedbackTopicPanelProps {
  topics: FeedbackTopic[];
  selectedId: number | null;
  spamCount: number;
  onSelect: (id: number | null) => void;
}

// 많이 나온 주제 (건수 순). 누르면 오른쪽 목록을 그 주제로 거름, 다시 누르면 해제
const FeedbackTopicPanel = ({
  topics,
  selectedId,
  spamCount,
  onSelect,
}: FeedbackTopicPanelProps) => (
  <section
    aria-labelledby="feedback-topic-title"
    className="flex w-[300px] shrink-0 flex-col self-start rounded-xl bg-subtle px-5 pt-5 pb-5"
  >
    <h2
      id="feedback-topic-title"
      className="pb-2 text-[15px] leading-normal font-semibold"
    >
      많이 나온 주제
    </h2>
    <ol className="flex flex-col">
      {[...topics]
        .sort((a, b) => b.count - a.count)
        .map((topic, index) => {
          const isSelected = topic.topicId === selectedId;
          return (
            <li
              key={topic.topicId}
              className="border-b border-line last:border-b-0"
            >
              <button
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelect(isSelected ? null : topic.topicId)}
                className={cn(
                  'flex h-[50px] w-full cursor-pointer items-center gap-3.5 text-left text-sm leading-normal',
                  isSelected && 'font-semibold',
                )}
              >
                <span className="w-3 text-[13px] text-fg-sub">{index + 1}</span>
                <span className="min-w-0 flex-1 truncate">{topic.name}</span>
                {topic.surge && (
                  <span className="flex items-center gap-1 text-xs font-medium text-conflict">
                    <span
                      aria-hidden="true"
                      className="size-1.5 rounded-full bg-conflict"
                    />
                    급증
                  </span>
                )}
                <span className="text-[13px] font-normal text-fg-sub">
                  {topic.count}건
                </span>
              </button>
            </li>
          );
        })}
    </ol>
    {spamCount > 0 && (
      <p className="pt-2 text-xs leading-normal text-fg-sub">
        스팸 {spamCount}건 제외
      </p>
    )}
  </section>
);

export default FeedbackTopicPanel;
