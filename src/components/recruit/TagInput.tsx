import { useState } from 'react';

import useToast from '@/components/ui/useToast';

interface TagInputProps {
  label: string;
  tags: string[];
  onChange: (tags: string[]) => void;
  addLabel?: string;
  // 같은 태그를 또 넣으려 할 때 토스트
  duplicateMessage?: string;
}

// 검은 칩 + "+ 추가" (필요한 기술 · 내 기술 · 관심 분야 직접 입력)
const TagInput = ({
  label,
  tags,
  onChange,
  addLabel = '+ 기술 추가',
  duplicateMessage = '이미 추가된 기술 스택입니다.',
}: TagInputProps) => {
  const { showToast } = useToast();
  const [isAdding, setIsAdding] = useState(false);
  const [draft, setDraft] = useState('');

  const commit = () => {
    const value = draft.trim();
    setDraft('');
    setIsAdding(false);
    if (!value) return;
    if (tags.some((tag) => tag.toLowerCase() === value.toLowerCase())) {
      showToast({ type: 'error', message: duplicateMessage });
      return;
    }
    onChange([...tags, value]);
  };

  return (
    <div
      role="group"
      aria-label={label}
      className="flex flex-wrap items-center gap-1.5"
    >
      {tags.map((tag) => (
        <span
          key={tag}
          className="flex h-9 items-center gap-1 rounded-lg bg-dark pr-2 pl-3 text-[13px] leading-normal font-medium text-white"
        >
          {tag}
          <button
            type="button"
            aria-label={`${tag} 빼기`}
            onClick={() => onChange(tags.filter((item) => item !== tag))}
            className="cursor-pointer px-0.5 text-xs opacity-70 hover:opacity-100"
          >
            ×
          </button>
        </span>
      ))}
      {isAdding ? (
        <input
          autoFocus
          aria-label={`${label} 입력`}
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={commit}
          onKeyDown={(event) => {
            // 한글 조합 중 Enter는 글자 확정이라 태그로 넣지 않음
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
              event.preventDefault();
              commit();
            }
            if (event.key === 'Escape') {
              setDraft('');
              setIsAdding(false);
            }
          }}
          className="h-9 w-32 rounded-lg border border-input-border bg-surface px-2.5 text-[13px] outline-none focus:border-primary"
        />
      ) : (
        <button
          type="button"
          onClick={() => setIsAdding(true)}
          className="cursor-pointer px-1 text-[13px] leading-normal font-medium text-primary"
        >
          {addLabel}
        </button>
      )}
    </div>
  );
};

export default TagInput;
