import { cn } from '@/lib/cn';

interface ChipToggleGroupProps<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  values: T[];
  // 없으면 보기 전용 (켜진 칩만 검게)
  onChange?: (values: T[]) => void;
  size?: 'sm' | 'md';
}

// 여러 개 고르는 칩 묶음: 고른 칩은 검정, 안 고른 칩은 회색 (직무 · 분야)
const ChipToggleGroup = <T extends string>({
  label,
  options,
  values,
  onChange,
  size = 'md',
}: ChipToggleGroupProps<T>) => {
  const chipClass = (isOn: boolean) =>
    cn(
      'flex items-center rounded-md leading-normal',
      size === 'md' ? 'h-8 px-3 text-[13px]' : 'h-7 px-2.5 text-xs',
      isOn ? 'bg-dark font-medium text-white' : 'bg-secondary text-fg-muted',
    );

  if (!onChange) {
    return (
      <ul aria-label={label} className="flex flex-wrap gap-1">
        {options.map((option) => (
          <li
            key={option.value}
            aria-current={values.includes(option.value) || undefined}
            className={chipClass(values.includes(option.value))}
          >
            {option.label}
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1">
      {options.map((option) => {
        const isOn = values.includes(option.value);
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={isOn}
            onClick={() =>
              onChange(
                isOn
                  ? values.filter((value) => value !== option.value)
                  : options
                      .map((item) => item.value)
                      .filter(
                        (value) =>
                          value === option.value || values.includes(value),
                      ),
              )
            }
            className={cn(chipClass(isOn), 'cursor-pointer')}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
};

export default ChipToggleGroup;
