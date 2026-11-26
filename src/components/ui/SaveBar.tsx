import type { ReactNode } from 'react';

import Button from '@/components/ui/Button';

interface SaveBarProps {
  // 저장하지 않은 변경 수 (0이면 안 보임)
  count: number;
  // 저장하면 무슨 일이 생기는지 짧게
  hint?: ReactNode;
  isSaving?: boolean;
  // 바꾼 게 잘못됐으면 저장을 막음
  isSaveDisabled?: boolean;
  onReset: () => void;
  onSave: () => void;
}

// 저장 바: 모아 둔 변경을 한 번에 저장. 화면 맨 아래에 고정 (사이드바 w-66 오른쪽)
// 아래 빈 칸은 목록 마지막 줄이 가려지지 않게
const SaveBar = ({
  count,
  hint,
  isSaving = false,
  isSaveDisabled = false,
  onReset,
  onSave,
}: SaveBarProps) => {
  if (count === 0) return null;
  return (
    <>
      <div aria-hidden="true" className="h-16" />
      <div
        role="region"
        aria-label="저장하지 않은 변경"
        className="fixed right-0 bottom-0 left-66 z-[5] flex items-center justify-between gap-4 border-t border-frame-line bg-surface px-8 py-4 shadow-[0_-4px_12px_rgb(0_0_0/0.04)]"
      >
        <p className="text-sm leading-normal">
          저장하지 않은 변경{' '}
          <span className="font-semibold text-primary">{count}</span>건
          {hint && <span className="ml-2 text-[13px] text-fg-sub">{hint}</span>}
        </p>
        <div className="flex shrink-0 gap-2">
          <Button variant="secondary" disabled={isSaving} onClick={onReset}>
            되돌리기
          </Button>
          <Button
            isLoading={isSaving}
            disabled={isSaveDisabled}
            onClick={onSave}
          >
            저장
          </Button>
        </div>
      </div>
    </>
  );
};

export default SaveBar;
