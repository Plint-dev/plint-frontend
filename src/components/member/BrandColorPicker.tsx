import { cn } from '@/lib/cn';

interface BrandColorPickerProps {
  // null이면 기본 (회색 사이드바 · 파랑 포인트)
  value: string | null;
  onChange: (color: string | null) => void;
}

// 기본일 때 포인트 색 (직접 선택 창의 처음 값)
const DEFAULT_COLOR = '#1f56d4';

const PRESETS = [
  { color: '#d14b4b', label: '빨강' },
  { color: '#e0823d', label: '주황' },
  { color: '#3a9a62', label: '초록' },
  { color: DEFAULT_COLOR, label: '파랑' },
  { color: '#2f4175', label: '남색' },
  { color: '#2e3035', label: '검정' },
];

// 수정하지 않을 때 보여 주는 색과 이름 (추천 색이 아니면 색 코드)
export const BrandColorLabel = ({ value }: { value: string | null }) => {
  if (!value) return <span>기본</span>;
  return (
    <span className="flex items-center gap-2.5">
      <span
        aria-hidden="true"
        style={{ backgroundColor: value }}
        className="size-5 rounded-full border border-line"
      />
      {PRESETS.find((preset) => preset.color === value)?.label ??
        value.toUpperCase()}
    </span>
  );
};

const CheckIcon = () => (
  <svg
    aria-hidden="true"
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="m3.5 8.5 3 3 6-7" />
  </svg>
);

const SWATCH_CLASS =
  'flex size-9 cursor-pointer items-center justify-center rounded-full text-white ring-offset-2 ring-offset-surface';

// 직접 고르기 전 동그라미 (여러 색이 도는 무늬)
const CUSTOM_PATTERN =
  'conic-gradient(#e5484d, #f5a524, #46a758, #1f56d4, #8e4ec6, #e5484d)';

// 15c 회사 색상: 추천 색 · 직접 고르기 동그라미 (고르면 화면에 바로 적용)
const BrandColorPicker = ({ value, onChange }: BrandColorPickerProps) => {
  const isCustom =
    value !== null && !PRESETS.some((preset) => preset.color === value);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div
        role="group"
        aria-label="회사 색상"
        className="flex flex-wrap items-center gap-3"
      >
        {PRESETS.map((preset) => {
          const isSelected = preset.color === value;
          return (
            <button
              key={preset.color}
              type="button"
              aria-label={preset.label}
              aria-pressed={isSelected}
              title={preset.label}
              onClick={() => onChange(preset.color)}
              style={{ backgroundColor: preset.color }}
              className={cn(
                SWATCH_CLASS,
                'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-fg',
                isSelected && 'ring-2 ring-fg',
              )}
            >
              {isSelected && <CheckIcon />}
            </button>
          );
        })}
        {/* 추천 색과 직접 선택 사이 구분선 */}
        <span aria-hidden="true" className="h-6 w-px bg-line" />
        {/* 동그라미 전체가 색 고르기 창을 여는 입력칸 */}
        <label
          title={isCustom && value ? value.toUpperCase() : '직접 선택'}
          style={{
            background: isCustom && value ? value : CUSTOM_PATTERN,
          }}
          className={cn(
            SWATCH_CLASS,
            'relative has-focus-visible:outline-2 has-focus-visible:outline-offset-4 has-focus-visible:outline-fg',
            isCustom && 'ring-2 ring-fg',
          )}
        >
          <input
            type="color"
            aria-label="직접 선택"
            value={value ?? DEFAULT_COLOR}
            onChange={(event) => onChange(event.target.value.toLowerCase())}
            className="absolute inset-0 cursor-pointer opacity-0"
          />
          {isCustom ? (
            <CheckIcon />
          ) : (
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
            >
              <path d="M8 3.5v9M3.5 8h9" />
            </svg>
          )}
        </label>
        {/* 기본 색으로 (회색 사이드바 · 파랑 포인트) */}
        <button
          type="button"
          aria-label="초기화"
          title="초기화"
          disabled={value === null}
          onClick={() => onChange(null)}
          className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-input-border text-fg-sub hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fg disabled:cursor-default disabled:text-fg-disabled disabled:hover:bg-transparent"
        >
          <svg
            aria-hidden="true"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
            <path d="M3 3v5h5" />
          </svg>
        </button>
      </div>
    </div>
  );
};

export default BrandColorPicker;
