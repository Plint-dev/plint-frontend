import { useId, useState } from 'react';

import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';
import { cn } from '@/lib/cn';
import { MOCK_ASSIGNEE_CANDIDATES } from '@/mocks/task';

import type { UpdateReviewItem } from '@/mocks/task';

export interface ReviewResolution {
  text: string;
  // 이 항목을 이번 적용에서 빼면 true
  isExcluded: boolean;
  // 적용하면 태스크가 바뀌는지 (진행 중 · 완료 영향을 그대로 두면 false)
  isChange: boolean;
  assignee?: string;
}

interface UpdateReviewCardProps {
  item: UpdateReviewItem;
  resolution?: ReviewResolution;
  onResolve: (resolution: ReviewResolution | undefined) => void;
}

const KIND_LABEL: Record<UpdateReviewItem['kind'], string> = {
  IN_PROGRESS: '진행 중 영향',
  DONE_IMPACT: '완료된 태스크 영향',
  NO_ASSIGNEE: '담당자 미정',
  SCHEDULE_CONFLICT: '일정 겹침',
};

const BAR_CLASS = 'h-5 rounded-[3px]';

// 10j 일정 겹침: 날짜 축 위에 기존 · 새 작업 · 미룬 뒤를 막대로
const ScheduleChart = ({
  schedule,
  newLabel,
}: {
  schedule: NonNullable<UpdateReviewItem['schedule']>;
  newLabel: string;
}) => {
  const span = (range: { from: number; to: number }) => ({
    gridColumn: `${range.from + 1} / ${range.to + 2}`,
  });
  const rows = [
    {
      label: `기존 ${schedule.existing.label}`,
      range: schedule.existing,
      className: 'bg-track',
    },
    {
      label: `새 작업 ${newLabel}`,
      range: schedule.proposed,
      className: 'border border-conflict bg-conflict-soft',
    },
    {
      label: '미룬 뒤',
      range: schedule.postponed,
      className: 'border border-dashed border-primary',
    },
  ];

  return (
    <div aria-hidden="true" className="flex w-[568px] flex-col gap-2.5 text-xs">
      <div className="ml-[88px] grid grid-cols-5 text-fg-faint">
        {schedule.days.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      {rows.map((row) => (
        <div key={row.label} className="flex items-center">
          <span className="w-[88px] shrink-0 text-fg-sub">{row.label}</span>
          <div className="grid flex-1 grid-cols-5 rounded-[3px] bg-surface">
            <span
              className={cn(BAR_CLASS, row.className)}
              style={span(row.range)}
            />
          </div>
        </div>
      ))}
    </div>
  );
};

// 10j 확인이 필요한 갱신안 카드 · 10k 확인한 뒤 한 줄로 접힘
const UpdateReviewCard = ({
  item,
  resolution,
  onResolve,
}: UpdateReviewCardProps) => {
  const radioName = useId();
  const [assignee, setAssignee] = useState('');
  const [assigneeError, setAssigneeError] = useState('');
  const [isPostpone, setIsPostpone] = useState(true);
  const name = `${item.taskLabel} ${item.title}`;

  if (resolution) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-line px-4 py-3 text-[13px] leading-normal">
        <span aria-hidden="true" className="text-success">
          ✓
        </span>
        <p className="flex-1">
          <span className="font-semibold">{name}</span>
          <span className="ml-2 text-fg-sub">· {resolution.text}</span>
        </p>
        <button
          type="button"
          onClick={() => onResolve(undefined)}
          className="cursor-pointer text-xs font-medium text-primary"
        >
          다시 고치기
        </button>
      </div>
    );
  }

  const exclude = () =>
    onResolve({ text: '이 태스크는 뺌', isExcluded: true, isChange: false });

  // TODO: 갱신안 항목 처리 API(TSK-08) 연결
  const confirm = () => {
    if (item.kind === 'IN_PROGRESS') {
      onResolve({
        text: `바꾸지 않고 ${item.assignee} 님에게 알림`,
        isExcluded: false,
        isChange: false,
        assignee: item.assignee,
      });
    }
    if (item.kind === 'NO_ASSIGNEE') {
      if (!assignee) {
        setAssigneeError('담당자를 골라 주세요.');
        return;
      }
      onResolve({
        text: `${assignee} 님에게 맡김`,
        isExcluded: false,
        isChange: true,
        assignee,
      });
    }
    if (item.kind === 'SCHEDULE_CONFLICT' && item.schedule) {
      onResolve({
        text: isPostpone
          ? `${item.schedule.postponed.text}로 미룸`
          : '겹친 채로 둠',
        isExcluded: false,
        isChange: true,
        assignee: item.assignee,
      });
    }
  };

  const hasExclude =
    item.kind === 'NO_ASSIGNEE' || item.kind === 'SCHEDULE_CONFLICT';

  return (
    <section
      aria-label={`${KIND_LABEL[item.kind]} ${name}`}
      className="flex flex-col gap-3 rounded-xl bg-subtle px-4 py-4 leading-normal"
    >
      <p className="text-sm font-semibold">
        <span className="mr-2 inline-flex items-center gap-1.5 text-xs font-medium text-conflict">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-conflict"
          />
          {KIND_LABEL[item.kind]}
        </span>
        {item.kind === 'NO_ASSIGNEE' || item.kind === 'SCHEDULE_CONFLICT'
          ? `새 태스크 ${name}`
          : name}{' '}
        · {item.summary}
      </p>
      {item.description && (
        <p className="text-[13px] text-fg-sub">{item.description}</p>
      )}

      {item.kind === 'NO_ASSIGNEE' && (
        <div className="w-[200px]">
          <Select
            variant="dialog"
            aria-label="담당자 고르기"
            value={assignee}
            options={[
              { value: '', label: '담당자 고르기' },
              ...MOCK_ASSIGNEE_CANDIDATES.map((candidate) => ({
                value: candidate,
                label: candidate,
              })),
            ]}
            error={assigneeError}
            onChange={(event) => {
              setAssignee(event.target.value);
              setAssigneeError('');
            }}
          />
        </div>
      )}

      {item.kind === 'SCHEDULE_CONFLICT' && item.schedule && (
        <>
          <ScheduleChart schedule={item.schedule} newLabel={item.taskLabel} />
          <fieldset className="flex flex-col gap-2 text-sm">
            <legend className="sr-only">겹친 일정 처리</legend>
            <label className="flex cursor-pointer items-center gap-2 font-medium">
              <input
                type="radio"
                name={radioName}
                checked={isPostpone}
                onChange={() => setIsPostpone(true)}
                className="size-4 accent-primary"
              />
              {item.schedule.postponed.text}로 미루기
            </label>
            <label className="flex cursor-pointer items-center gap-2">
              <input
                type="radio"
                name={radioName}
                checked={!isPostpone}
                onChange={() => setIsPostpone(false)}
                className="size-4 accent-primary"
              />
              겹쳐도 그대로 두기
            </label>
          </fieldset>
        </>
      )}

      <div className="flex justify-end gap-2">
        {item.kind === 'DONE_IMPACT' ? (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                onResolve({
                  text: '그대로 둠',
                  isExcluded: false,
                  isChange: false,
                })
              }
            >
              그대로 두기
            </Button>
            <Button
              size="sm"
              onClick={() =>
                onResolve({
                  text: '재작업 태스크를 추가함',
                  isExcluded: false,
                  isChange: true,
                  assignee: item.assignee,
                })
              }
            >
              재작업 추가
            </Button>
          </>
        ) : (
          <>
            {hasExclude && (
              <Button variant="outline" size="sm" onClick={exclude}>
                이 태스크 빼기
              </Button>
            )}
            <Button size="sm" onClick={confirm}>
              확인
            </Button>
          </>
        )}
      </div>
    </section>
  );
};

export default UpdateReviewCard;
