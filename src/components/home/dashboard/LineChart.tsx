import { cn } from '@/lib/cn';

import type { DayPoint } from '@/components/home/dashboard/types';

export interface ChartSeries {
  key: string;
  label: string;
  values: number[];
  // 선 · 점 색 (stroke-* / text-* 와 같은 토큰 이름)
  tone: 'primary' | 'success';
  isDashed?: boolean;
  showValues?: boolean;
}

interface LineChartProps {
  days: DayPoint[];
  series: ChartSeries[];
  yMax: number;
  yStep: number;
  // 이 값 이상인 날을 빨간 점 · 구간으로 강조 (이번 주 이슈)
  threshold?: number;
  // 첫 계열 아래를 옅게 채움
  hasArea?: boolean;
}

// 02f 홈 꺾은선. 위 18px · 아래 32px(날짜) 여백, 왼쪽 24px(눈금)
const PLOT_TOP = 18;
const PLOT_HEIGHT = 150;
const GUTTER = 24;

const TONE_CLASS = {
  primary: { stroke: 'stroke-primary', text: 'text-primary' },
  success: { stroke: 'stroke-success', text: 'text-success' },
} as const;

const LineChart = ({
  days,
  series,
  yMax,
  yStep,
  threshold,
  hasArea = false,
}: LineChartProps) => {
  const count = days.length;
  // 가로는 칸 가운데에 점 (0~100%)
  const xPercent = (index: number) => ((index + 0.5) / count) * 100;
  const yPx = (value: number) => PLOT_TOP + PLOT_HEIGHT * (1 - value / yMax);
  const ticks = Array.from(
    { length: Math.floor(yMax / yStep) + 1 },
    (_, index) => index * yStep,
  );
  const isHigh = (value: number) =>
    threshold !== undefined && value >= threshold;
  const lastIndex = count - 1;

  // SVG는 가로 100칸 · 세로 px로 그리고 가로만 늘림 (선 두께는 유지)
  const path = (values: number[]) =>
    values
      .map(
        (value, index) =>
          `${index ? 'L' : 'M'}${xPercent(index)} ${yPx(value)}`,
      )
      .join(' ');

  return (
    <div className="relative h-[200px] w-full" aria-hidden="true">
      {ticks.map((tick) => (
        <div
          key={tick}
          className="absolute right-0 left-6 flex items-center"
          style={{ top: yPx(tick) }}
        >
          <span className="absolute -left-1.5 -translate-x-full -translate-y-1/2 text-[11px] leading-normal text-fg-sub">
            {tick}
          </span>
          <span
            className={cn(
              'h-px w-full bg-frame-line',
              tick !== 0 && 'opacity-60',
            )}
          />
        </div>
      ))}

      <div className="absolute inset-y-0 right-0" style={{ left: GUTTER }}>
        {threshold !== undefined && (
          <>
            <div
              className="absolute inset-x-0 bg-danger-soft opacity-60"
              style={{ top: PLOT_TOP, height: yPx(threshold) - PLOT_TOP }}
            />
            <div
              className="absolute inset-x-0 border-t-2 border-dashed border-danger"
              style={{ top: yPx(threshold) - 1 }}
            />
            <span
              className="absolute right-0 -translate-y-full text-[10px] leading-normal font-semibold text-danger"
              style={{ top: yPx(threshold) - 1 }}
            >
              {threshold}건
            </span>
          </>
        )}

        <svg
          className="absolute inset-0 size-full overflow-visible"
          viewBox="0 0 100 200"
          preserveAspectRatio="none"
        >
          {hasArea && series[0] && (
            <>
              <defs>
                <linearGradient id="chart-area" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="0"
                    className="[stop-color:var(--color-primary)] [stop-opacity:0.16]"
                  />
                  <stop
                    offset="1"
                    className="[stop-color:var(--color-primary)] [stop-opacity:0]"
                  />
                </linearGradient>
              </defs>
              <path
                d={`${path(series[0].values)} L${xPercent(lastIndex)} ${yPx(0)} L${xPercent(0)} ${yPx(0)} Z`}
                fill="url(#chart-area)"
              />
            </>
          )}
          {series.map((line) => (
            <path
              key={line.key}
              d={path(line.values)}
              fill="none"
              strokeWidth={2}
              strokeLinejoin="round"
              strokeDasharray={line.isDashed ? '5 4' : undefined}
              vectorEffect="non-scaling-stroke"
              className={TONE_CLASS[line.tone].stroke}
            />
          ))}
        </svg>

        {series.map((line) =>
          line.values.map((value, index) => {
            const high = isHigh(value);
            return (
              <div
                key={`${line.key}-${index}`}
                className="absolute -translate-x-1/2"
                style={{ left: `${xPercent(index)}%`, top: yPx(value) }}
              >
                <span
                  className={cn(
                    'absolute left-1/2 block -translate-1/2 rounded-full border-2',
                    high
                      ? 'size-3 border-surface bg-danger'
                      : cn(
                          'size-[9px] bg-surface',
                          line.tone === 'primary'
                            ? 'border-primary'
                            : 'border-success',
                        ),
                  )}
                />
                {line.showValues && (
                  <span
                    className={cn(
                      'absolute bottom-1.5 left-1/2 -translate-x-1/2 text-center leading-normal',
                      high
                        ? 'text-xs font-bold text-danger'
                        : cn(
                            'font-semibold',
                            series.length > 1 ? 'text-[11px]' : 'text-xs',
                            TONE_CLASS[line.tone].text,
                          ),
                    )}
                  >
                    {value}
                  </span>
                )}
              </div>
            );
          }),
        )}

        {days.map((day, index) => (
          <div
            key={day.date}
            className="absolute top-[176px] flex w-10 -translate-x-1/2 flex-col items-center leading-normal"
            style={{ left: `${xPercent(index)}%` }}
          >
            <span
              className={cn(
                'text-[11px]',
                index === lastIndex ? 'font-semibold text-fg' : 'text-fg-sub',
              )}
            >
              {day.date}
            </span>
            <span className="text-[10px] text-fg-sub">{day.day}</span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default LineChart;
