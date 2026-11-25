import {
  DashboardCard,
  DashboardSummary,
} from '@/components/home/dashboard/DashboardCard';
import LineChart from '@/components/home/dashboard/LineChart';

import type {
  ProjectIssuePoint,
  WeeklyIssuePoint,
} from '@/components/home/dashboard/types';

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

// 눈금이 2칸 단위로 떨어지게 위쪽을 올림
// 세로 눈금: 1 · 2 · 5 · 10 · 20 · 50 … 중 4칸 이하가 되는 간격, 맨 위는 그 배수로 올림
// 이슈가 많은 날(55건)도 눈금이 겹치지 않게 (0 · 20 · 40 · 60)
const MAX_TICK_GAPS = 4;
const chartScale = (values: number[], minMax: number) => {
  const max = Math.max(minMax, ...values);
  for (let magnitude = 1; ; magnitude *= 10) {
    for (const base of [1, 2, 5]) {
      const step = base * magnitude;
      const gaps = Math.ceil(max / step);
      if (gaps <= MAX_TICK_GAPS) return { yMax: gaps * step, yStep: step };
    }
  }
};

interface WeeklyIssueCardProps {
  points: WeeklyIssuePoint[];
  lastWeekTotal: number;
  // 이 건수 이상인 날을 이슈 많은 날로 강조 (서버 busyThreshold)
  busyThreshold: number;
}

const diffText = (diff: number) => {
  if (diff > 0) return `지난주보다 ${diff}건 많아요`;
  if (diff < 0) return `지난주보다 ${-diff}건 적어요`;
  return '지난주와 같아요';
};

export const WeeklyIssueCard = ({
  points,
  lastWeekTotal,
  busyThreshold,
}: WeeklyIssueCardProps) => {
  const counts = points.map((point) => point.count);
  const total = sum(counts);

  return (
    <DashboardCard
      title="이번 주 이슈"
      aside={
        <p className="flex shrink-0 items-center gap-1.5 text-xs leading-normal text-fg-sub">
          <span aria-hidden="true" className="size-2 rounded-full bg-danger" />
          {busyThreshold}건 이상 · 이슈 많은 날
        </p>
      }
    >
      <DashboardSummary
        value={total}
        text={`건 · ${diffText(total - lastWeekTotal)}`}
      />
      <LineChart
        days={points}
        // 이슈 많은 날 기준선이 늘 보이게 기준보다 조금 위까지
        {...chartScale(counts, Math.max(8, busyThreshold + 2))}
        threshold={busyThreshold}
        hasArea
        series={[
          {
            key: 'count',
            label: '새 이슈',
            values: counts,
            tone: 'primary',
            showValues: true,
          },
        ]}
      />
    </DashboardCard>
  );
};

interface ProjectIssueCardProps {
  projectName: string;
  points: ProjectIssuePoint[];
  openCount: number;
}

export const ProjectIssueCard = ({
  projectName,
  points,
  openCount,
}: ProjectIssueCardProps) => {
  const created = points.map((point) => point.created);
  const resolved = points.map((point) => point.resolved);

  return (
    <DashboardCard
      title={`${projectName} · 프로젝트 이슈`}
      aside={
        <ul className="flex shrink-0 items-center gap-3 text-xs leading-normal text-fg-sub">
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-0.5 w-3.5 bg-primary" />새
            이슈
          </li>
          <li className="flex items-center gap-1.5">
            <span aria-hidden="true" className="h-0.5 w-3.5 bg-success" />
            해결
          </li>
        </ul>
      }
    >
      <DashboardSummary
        value={sum(created)}
        text={`건 생김 · ${sum(resolved)}건 해결 · 미결 ${openCount}건`}
      />
      <LineChart
        days={points}
        {...chartScale([...created, ...resolved], 6)}
        series={[
          {
            key: 'created',
            label: '새 이슈',
            values: created,
            tone: 'primary',
            showValues: true,
          },
          {
            key: 'resolved',
            label: '해결',
            values: resolved,
            tone: 'success',
            isDashed: true,
          },
        ]}
      />
    </DashboardCard>
  );
};
