import { choiceChipClass } from '@/components/recruit/choiceChip';

interface ChoiceChipsProps<T extends string> {
  label: string;
  options: { value: T; label: string }[];
  // 하나만 고르면 value, 여러 개면 values
  value?: T;
  values?: T[];
  onChange: (value: T) => void;
}

// 칩 중에서 고르는 묶음 (근무 형태 · 면접 · 역할)
const ChoiceChips = <T extends string>({
  label,
  options,
  value,
  values,
  onChange,
}: ChoiceChipsProps<T>) => {
  const isMulti = values !== undefined;
  return (
    <div
      role={isMulti ? 'group' : 'radiogroup'}
      aria-label={label}
      className="flex flex-wrap gap-1.5"
    >
      {options.map((option) => {
        const isOn = isMulti
          ? values.includes(option.value)
          : option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            role={isMulti ? undefined : 'radio'}
            aria-checked={isMulti ? undefined : isOn}
            aria-pressed={isMulti ? isOn : undefined}
            onClick={() => onChange(option.value)}
            className={choiceChipClass(isOn)}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
};

export default ChoiceChips;
