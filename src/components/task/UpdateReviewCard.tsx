import { useId, useState } from 'react';

import Button from '@/components/ui/Button';
import Select from '@/components/ui/Select';
import { useAssigneeCandidates } from '@/features/task/hooks';
import { cn } from '@/lib/cn';
import { formatMonthDay } from '@/lib/date';
import { JOB_LABEL } from '@/types/code';

import type {
  TaskUpdateAction,
  TaskUpdateItemRequest,
  TaskUpdateReview,
  TaskUpdateReviewKind,
} from '@/features/task/types';

interface UpdateReviewCardProps {
  item: TaskUpdateReview;
  isSaving: boolean;
  onHandle: (request: TaskUpdateItemRequest) => void;
}

const KIND_LABEL: Record<TaskUpdateReviewKind, string> = {
  IN_PROGRESS: '진행 중 영향',
  DONE_IMPACT: '완료된 태스크 영향',
  NO_ASSIGNEE: '담당자 미정',
  SCHEDULE_CONFLICT: '일정 겹침',
};

const DAY_MS = 24 * 60 * 60 * 1000;

const formatPeriod = (from?: string | null, to?: string | null) =>
  from && to ? `${formatMonthDay(from)} ~ ${formatMonthDay(to)}` : '기간 미정';

// 확인한 뒤 한 줄로 접었을 때의 설명
const resolvedText = (item: TaskUpdateReview) => {
  if (item.status === 'SKIPPED') return '이 태스크는 뺌';
  const assignee = item.task?.assignee?.name;
  const texts: Partial<Record<TaskUpdateAction, string>> = {
    CHECKED:
      item.reviewKind === 'NO_ASSIGNEE'
        ? '담당자를 정함'
        : item.change === 'DELETE'
          ? '취소함'
          : assignee
            ? `바꾸고 ${assignee} 님에게 알림`
            : '바꿈',
    KEEP: '바꾸지 않고 그대로 둠',
    REWORK: '재작업 태스크를 추가함',
    POSTPONE: `${formatPeriod(item.proposed.startDate, item.proposed.endDate)}로 미룸`,
    KEEP_OVERLAP: '겹친 채로 둠',
  };
  return (item.action && texts[item.action]) ?? '';
};

const summary = (item: TaskUpdateReview) => {
  switch (item.reviewKind) {
    case 'IN_PROGRESS':
      return `${item.task?.assignee?.name ?? '담당자'} 님이 진행 중이에요`;
    case 'DONE_IMPACT':
      return '완료한 태스크예요';
    case 'NO_ASSIGNEE':
      return [
        item.proposed.role && JOB_LABEL[item.proposed.role],
        formatPeriod(item.proposed.startDate, item.proposed.endDate),
      ]
        .filter(Boolean)
        .join(' · ');
    case 'SCHEDULE_CONFLICT':
      return item.conflictWith
        ? `${item.conflictWith.label} ${item.conflictWith.title}과 겹쳐요`
        : '같은 담당자의 일정과 겹쳐요';
  }
};

const description = (item: TaskUpdateReview) => {
  if (item.reviewKind === 'DONE_IMPACT' && item.requirement) {
    return `연결된 요구사항(${item.requirement.label})이 바뀌었어요.`;
  }
  if (item.change === 'MODIFY' && item.proposed.title) {
    return `바뀔 제목: ${item.proposed.title}`;
  }
  if (item.change === 'DELETE') return '요구사항이 빠져 이 태스크를 취소해요.';
  return item.proposed.reason;
};

const BAR_CLASS = 'h-5 rounded-[3px]';

interface Range {
  from: string;
  to: string;
}

// 10j 일정 겹침: 날짜 축 위에 기존 · 새 작업 · 미룬 뒤를 막대로 (하루 한 칸)
const ScheduleChart = ({
  existing,
  proposed,
  postponed,
}: {
  existing: Range & { label: string };
  proposed: Range;
  postponed: Range;
}) => {
  const ranges = [existing, proposed, postponed];
  const start = Math.min(...ranges.map((range) => Date.parse(range.from)));
  const end = Math.max(...ranges.map((range) => Date.parse(range.to)));
  const days = Math.round((end - start) / DAY_MS) + 1;
  const column = (date: string) =>
    Math.round((Date.parse(date) - start) / DAY_MS) + 1;
  const span = (range: Range) => ({
    gridColumn: `${column(range.from)} / ${column(range.to) + 1}`,
  });
  const grid = { gridTemplateColumns: `repeat(${days}, minmax(0, 1fr))` };
  // 날짜는 대여섯 개만 표시
  const step = Math.max(1, Math.ceil(days / 5));
  const labels = Array.from({ length: days }, (_, index) => index).filter(
    (index) => index % step === 0,
  );
  const rows = [
    {
      label: `기존 ${existing.label}`,
      range: existing,
      className: 'bg-track',
    },
    {
      label: '새 작업',
      range: proposed,
      className: 'border border-conflict bg-conflict-soft',
    },
    {
      label: '미룬 뒤',
      range: postponed,
      className: 'border border-dashed border-primary',
    },
  ];

  return (
    <div aria-hidden="true" className="flex w-[568px] flex-col gap-2.5 text-xs">
      <div className="ml-[88px] grid text-fg-faint" style={grid}>
        {labels.map((index) => (
          <span
            key={index}
            style={{ gridColumn: `${index + 1} / span ${step}` }}
          >
            {formatMonthDay(
              new Date(start + index * DAY_MS).toISOString().slice(0, 10),
            )}
          </span>
        ))}
      </div>
      {rows.map((row) => (
        <div key={row.label} className="flex items-center">
          <span className="w-[88px] shrink-0 text-fg-sub">{row.label}</span>
          <div className="grid flex-1 rounded-[3px] bg-surface" style={grid}>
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

// 담당자 미정: 직무가 맞고 기간 안 태스크가 적은 순으로 최대 3명 (TSK-09)
const AssigneePicker = ({
  itemId,
  value,
  error,
  onChange,
}: {
  itemId: number;
  value: string;
  error: string;
  onChange: (value: string) => void;
}) => {
  const candidatesQuery = useAssigneeCandidates(itemId, true);
  const candidates = candidatesQuery.data ?? [];

  return (
    <div className="flex w-[280px] flex-col gap-1.5">
      <Select
        variant="dialog"
        aria-label="담당자 고르기"
        value={value}
        disabled={candidatesQuery.isPending}
        options={[
          { value: '', label: '담당자 고르기' },
          ...candidates.map((candidate) => ({
            value: String(candidate.userId),
            label: `${candidate.name} · 기간 안 태스크 ${candidate.tasksInPeriod}개`,
          })),
        ]}
        error={error}
        onChange={(event) => onChange(event.target.value)}
      />
      {candidatesQuery.isSuccess && candidates.length === 0 && (
        <p className="text-xs text-fg-sub">
          직무가 맞는 멤버가 없어요. 이 태스크를 빼 두고 나중에 맡겨 주세요.
        </p>
      )}
      {candidatesQuery.isError && (
        <p className="text-xs text-danger">담당자 후보를 불러오지 못했어요.</p>
      )}
    </div>
  );
};

// 10j 확인이 필요한 갱신안 카드 · 10k 확인한 뒤 한 줄로 접힘
const UpdateReviewCard = ({
  item,
  isSaving,
  onHandle,
}: UpdateReviewCardProps) => {
  const radioName = useId();
  const [assigneeId, setAssigneeId] = useState('');
  const [assigneeError, setAssigneeError] = useState('');
  const [isPostpone, setIsPostpone] = useState(true);
  // 처리를 골랐어도 다시 고치기를 누르면 카드를 다시 펼침
  const [isEditing, setIsEditing] = useState(false);
  const name = item.task
    ? `${item.task.label} ${item.task.title}`
    : `새 태스크 ${item.proposed.title ?? ''}`;
  const isResolved =
    !isEditing && (item.status === 'SKIPPED' || item.action !== null);

  const handle = (request: TaskUpdateItemRequest) => {
    setIsEditing(false);
    onHandle(request);
  };

  if (isResolved) {
    return (
      <div className="flex items-center gap-2.5 rounded-xl border border-line px-4 py-3 text-[13px] leading-normal">
        <span aria-hidden="true" className="text-success">
          ✓
        </span>
        <p className="flex-1">
          <span className="font-semibold">{name}</span>
          <span className="ml-2 text-fg-sub">· {resolvedText(item)}</span>
        </p>
        <button
          type="button"
          onClick={() => setIsEditing(true)}
          className="cursor-pointer text-xs font-medium text-primary"
        >
          다시 고치기
        </button>
      </div>
    );
  }

  const confirm = () => {
    if (item.reviewKind === 'NO_ASSIGNEE') {
      if (!assigneeId) {
        setAssigneeError('담당자를 골라 주세요.');
        return;
      }
      handle({
        action: 'CHECKED',
        proposed: { assigneeId: Number(assigneeId) },
      });
      return;
    }
    if (item.reviewKind === 'SCHEDULE_CONFLICT') {
      handle({ action: isPostpone ? 'POSTPONE' : 'KEEP_OVERLAP' });
      return;
    }
    handle({ action: 'CHECKED' });
  };

  const hasExclude =
    item.reviewKind === 'NO_ASSIGNEE' ||
    item.reviewKind === 'SCHEDULE_CONFLICT';
  const note = description(item);
  const { startDate, endDate } = item.proposed;

  return (
    <section
      aria-label={`${KIND_LABEL[item.reviewKind]} ${name}`}
      className="flex flex-col gap-3 rounded-xl bg-subtle px-4 py-4 leading-normal"
    >
      <p className="text-sm font-semibold">
        <span className="mr-2 inline-flex items-center gap-1.5 text-xs font-medium text-conflict">
          <span
            aria-hidden="true"
            className="size-1.5 rounded-full bg-conflict"
          />
          {KIND_LABEL[item.reviewKind]}
        </span>
        {name} · {summary(item)}
      </p>
      {note && <p className="text-[13px] text-fg-sub">{note}</p>}

      {item.reviewKind === 'NO_ASSIGNEE' && (
        <AssigneePicker
          itemId={item.itemId}
          value={assigneeId}
          error={assigneeError}
          onChange={(value) => {
            setAssigneeId(value);
            setAssigneeError('');
          }}
        />
      )}

      {item.reviewKind === 'SCHEDULE_CONFLICT' && item.postponeTo && (
        <>
          {item.conflictWith && startDate && endDate && (
            <ScheduleChart
              existing={item.conflictWith}
              proposed={{ from: startDate, to: endDate }}
              postponed={item.postponeTo}
            />
          )}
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
              {formatPeriod(item.postponeTo.from, item.postponeTo.to)}로 미루기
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
        {hasExclude && (
          <Button
            variant="outline"
            size="sm"
            disabled={isSaving}
            onClick={() => handle({ action: 'EXCLUDE' })}
          >
            이 태스크 빼기
          </Button>
        )}
        {(item.reviewKind === 'IN_PROGRESS' ||
          item.reviewKind === 'DONE_IMPACT') && (
          <Button
            variant="outline"
            size="sm"
            disabled={isSaving}
            onClick={() => handle({ action: 'KEEP' })}
          >
            그대로 두기
          </Button>
        )}
        {item.reviewKind === 'DONE_IMPACT' && item.change === 'MODIFY' ? (
          <Button
            size="sm"
            disabled={isSaving}
            onClick={() => handle({ action: 'REWORK' })}
          >
            재작업 추가
          </Button>
        ) : (
          <Button size="sm" disabled={isSaving} onClick={confirm}>
            {item.reviewKind === 'IN_PROGRESS' ||
            item.reviewKind === 'DONE_IMPACT'
              ? '바꾸기'
              : '확인'}
          </Button>
        )}
      </div>
    </section>
  );
};

export default UpdateReviewCard;
