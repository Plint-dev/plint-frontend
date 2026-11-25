import { useState } from 'react';

import { FIELD_LABEL_CLASS } from '@/components/recruit/FormCard';
import { thisMonthString } from '@/components/recruit/recruitLabels';
import Select from '@/components/ui/Select';

interface MonthPickerProps {
  // 칸 이름 (예: 시작 기간)
  label: string;
  // 'YYYY-MM', null = 미정
  value: string | null;
  // 고를 수 있는 가장 이른 달 'YYYY-MM' (이번 달, 종료 기간은 시작 기간)
  min: string;
  // 수정 화면에서 이미 저장된 달. min보다 앞(과거)이어도 목록에 남겨 보여 줌
  saved?: string | null;
  invalid?: boolean;
  onChange: (value: string | null) => void;
}

const pad = (value: number) => String(value).padStart(2, '0');

// 앞으로 몇 해까지 고를 수 있는지 (올해 ~ 올해+3)
const YEARS_AHEAD = 3;

// 연 · 월 고르기 + 미정. input type=month는 Safari가 지원하지 않아 Select 두 개로
// 과거 · min보다 앞선 달은 목록에서 빼서 애초에 못 고르게 함 (저장된 달만 예외)
const MonthPicker = ({
  label,
  value,
  min,
  saved,
  invalid,
  onChange,
}: MonthPickerProps) => {
  const isAllowed = (target: string) => target >= min || target === saved;
  const clamp = (target: string) => (isAllowed(target) ? target : min);

  // 미정으로 바꿔도 고른 달을 기억해 두고, 미정을 풀면 그 달로 돌아감 (그새 min이 늦어졌으면 min)
  const [lastMonth, setLastMonth] = useState(value ?? thisMonthString());
  const shown = value ?? clamp(lastMonth);
  const year = shown.slice(0, 4);
  const month = shown.slice(5, 7);
  const isUnset = value === null;

  const thisYear = Number(thisMonthString().slice(0, 4));
  const minYear = Number(min.slice(0, 4));
  const years = Array.from(
    { length: YEARS_AHEAD + 1 },
    (_, index) => thisYear + index,
  ).filter((item) => item >= minYear);
  if (saved && !years.includes(Number(saved.slice(0, 4))))
    years.unshift(Number(saved.slice(0, 4)));
  const yearOptions = years
    .sort((a, b) => a - b)
    .map((item) => ({ value: String(item), label: `${item}년` }));
  const monthOptions = Array.from({ length: 12 }, (_, index) => pad(index + 1))
    .filter((item) => isAllowed(`${year}-${item}`))
    .map((item) => ({ value: item, label: `${Number(item)}월` }));

  const pick = (next: string) => {
    const allowed = clamp(next);
    setLastMonth(allowed);
    onChange(allowed);
  };

  return (
    <div role="group" aria-label={label} className="flex flex-col gap-1.5">
      <span aria-hidden="true" className={FIELD_LABEL_CLASS}>
        {label}
      </span>
      <div className="flex items-center gap-2">
        <div className="min-w-0 flex-1">
          <Select
            variant="dialog"
            aria-label={`${label} 연도`}
            aria-invalid={invalid || undefined}
            value={year}
            options={yearOptions}
            disabled={isUnset}
            onChange={(event) => pick(`${event.target.value}-${month}`)}
          />
        </div>
        <div className="w-[84px] shrink-0">
          <Select
            variant="dialog"
            aria-label={`${label} 월`}
            aria-invalid={invalid || undefined}
            value={month}
            options={monthOptions}
            disabled={isUnset}
            onChange={(event) => pick(`${year}-${event.target.value}`)}
          />
        </div>
        <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[13px] leading-normal text-fg-sub">
          <input
            type="checkbox"
            checked={isUnset}
            onChange={(event) =>
              onChange(event.target.checked ? null : clamp(lastMonth))
            }
            className="size-4 cursor-pointer accent-primary"
          />
          미정
        </label>
      </div>
    </div>
  );
};

export default MonthPicker;
