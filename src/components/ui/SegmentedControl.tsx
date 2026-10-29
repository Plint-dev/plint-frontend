import { cn } from '@/lib/cn';

interface SegmentedOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedControlProps<T extends string> {
  label: string;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  // 칸을 너비에 맞춰 똑같이 나눔 (패널의 미해결 · 해결 · 전체처럼)
  isFull?: boolean;
  className?: string;
}

// 회색 바탕 안에서 하나를 고르는 선택 묶음 (Figma '선택 묶음')
const SegmentedControl = <T extends string>({
  label,
  options,
  value,
  onChange,
  isFull = false,
  className,
}: SegmentedControlProps<T>) => {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn(
        'flex rounded-[9px] bg-line p-[3px]',
        isFull ? 'w-full' : 'w-fit',
        className,
      )}
    >
      {options.map((option) => {
        const isSelected = option.value === value;

        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onChange(option.value)}
            className={cn(
              'flex h-8 cursor-pointer items-center justify-center rounded-[7px] px-3.5 text-[13px] leading-normal whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-primary',
              isFull && 'flex-1',
              isSelected
                ? 'bg-surface font-semibold text-fg'
                : 'text-fg-sub hover:text-fg',
            )}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
};

export default SegmentedControl;
