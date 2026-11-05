import { useEffect, useId, useState } from 'react';

import MiniCalendar from '@/components/schedule/MiniCalendar';
import {
  formatWithWeekday,
  startOfMonth,
} from '@/components/schedule/scheduleDate';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import FormField from '@/components/ui/FormField';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import Popover from '@/components/ui/Popover';
import SegmentedControl from '@/components/ui/SegmentedControl';
import Select from '@/components/ui/Select';
import Textarea from '@/components/ui/Textarea';
import { cn } from '@/lib/cn';

import type { ScheduleVisibility } from '@/mocks/schedule';

export interface ScheduleDraft {
  title: string;
  visibility: ScheduleVisibility;
  startDate: string;
  endDate: string;
  startTime?: string;
  endTime?: string;
  memo: string;
}

interface ScheduleCreateModalProps {
  isOpen: boolean;
  defaultDate: string;
  onClose: () => void;
  onSubmit: (draft: ScheduleDraft) => void;
}

const TITLE_MAX = 100;

// 마지막으로 고른 공개 범위를 다음에 기본값으로 (처음은 팀)
const VISIBILITY_KEY = 'plint:schedule-visibility';

const readVisibility = (): ScheduleVisibility => {
  try {
    return localStorage.getItem(VISIBILITY_KEY) === 'PERSONAL'
      ? 'PERSONAL'
      : 'TEAM';
  } catch {
    return 'TEAM';
  }
};

const saveVisibility = (value: ScheduleVisibility) => {
  try {
    localStorage.setItem(VISIBILITY_KEY, value);
  } catch {
    // 저장이 막힌 브라우저면 다음에 다시 팀으로 시작
  }
};

// 5분 단위 시각 (00:00 ~ 23:55)
const TIME_OPTIONS = Array.from({ length: 24 * 12 }, (_, index) => {
  const value = `${String(Math.floor(index / 12)).padStart(2, '0')}:${String(
    (index % 12) * 5,
  ).padStart(2, '0')}`;
  return { value, label: value };
});

interface DateFieldProps {
  label: string;
  value: string;
  error?: boolean;
  onChange: (value: string) => void;
}

// 날짜 고르기: 누르면 작은 달력이 펼쳐짐
const DateField = ({ label, value, error, onChange }: DateFieldProps) => {
  const id = useId();
  const [isOpen, setIsOpen] = useState(false);
  const [month, setMonth] = useState(startOfMonth(value));

  return (
    <FormField id={id} label={label} className="flex flex-1 flex-col gap-1.5">
      <Popover
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        panelClassName="left-0 w-[260px] p-3"
        trigger={
          <button
            id={id}
            type="button"
            aria-expanded={isOpen}
            aria-invalid={error || undefined}
            onClick={() => {
              setMonth(startOfMonth(value));
              setIsOpen(!isOpen);
            }}
            className={cn(
              'flex h-10 w-full cursor-pointer items-center justify-between rounded-[10px] border bg-surface px-3 text-sm leading-normal',
              error
                ? 'border-danger'
                : 'border-input-border aria-expanded:border-primary',
            )}
          >
            {formatWithWeekday(value)}
            <ArrowDownIcon size={14} />
          </button>
        }
      >
        <MiniCalendar
          month={month}
          onMonthChange={setMonth}
          start={value}
          onSelect={(day) => {
            onChange(day);
            setIsOpen(false);
          }}
        />
      </Popover>
    </FormField>
  );
};

interface ScheduleFormProps {
  titleId: string;
  defaultDate: string;
  onDirtyChange: (isDirty: boolean) => void;
  onCancel: (isDirty: boolean) => void;
  onSubmit: (draft: ScheduleDraft) => void;
}

const ScheduleForm = ({
  titleId,
  defaultDate,
  onDirtyChange,
  onCancel,
  onSubmit,
}: ScheduleFormProps) => {
  const [title, setTitle] = useState('');
  // 처음 연 순간의 공개 범위. 바꿨는지 비교하려고 따로 둠
  const [initialVisibility] = useState(readVisibility);
  const [visibility, setVisibility] = useState(initialVisibility);
  const [startDate, setStartDate] = useState(defaultDate);
  const [endDate, setEndDate] = useState(defaultDate);
  const [hasTime, setHasTime] = useState(false);
  const [startTime, setStartTime] = useState('14:00');
  const [endTime, setEndTime] = useState('15:00');
  const [memo, setMemo] = useState('');
  const [titleError, setTitleError] = useState<string>();
  const [periodError, setPeriodError] = useState<string>();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 처음 값에서 하나라도 바꿨으면 닫을 때 한 번 더 물음
  const isDirty = Boolean(
    title.trim() ||
    memo.trim() ||
    visibility !== initialVisibility ||
    startDate !== defaultDate ||
    endDate !== defaultDate ||
    hasTime,
  );
  useEffect(() => onDirtyChange(isDirty), [isDirty, onDirtyChange]);

  const handleSubmit = () => {
    if (isSubmitting) return;
    let isValid = true;
    if (!title.trim()) {
      setTitleError('제목을 입력해 주세요.');
      isValid = false;
    }
    if (endDate < startDate) {
      setPeriodError('종료일은 시작일 이후여야 합니다.');
      isValid = false;
    } else if (hasTime && endDate === startDate && endTime <= startTime) {
      setPeriodError('종료 시각은 시작 시각 이후여야 합니다.');
      isValid = false;
    }
    if (!isValid) return;

    setIsSubmitting(true);
    saveVisibility(visibility);
    onSubmit({
      title: title.trim(),
      visibility,
      startDate,
      endDate,
      ...(hasTime && { startTime, endTime }),
      memo: memo.trim(),
    });
  };

  const changePeriod =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value);
      setPeriodError(undefined);
    };

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        handleSubmit();
      }}
      className="flex flex-col gap-5"
    >
      <h2 id={titleId} className="text-xl leading-normal font-semibold">
        일정 추가
      </h2>

      <Input
        variant="dialog"
        label="제목"
        placeholder="예: 병원 예약"
        value={title}
        maxLength={TITLE_MAX}
        hint={
          title.length >= TITLE_MAX
            ? `최대 ${TITLE_MAX}자까지 쓸 수 있어요`
            : undefined
        }
        error={titleError}
        onChange={(event) => {
          setTitle(event.target.value);
          setTitleError(undefined);
        }}
      />

      <div className="flex flex-col gap-1.5">
        <span
          aria-hidden="true"
          className="text-[13px] leading-normal font-medium"
        >
          공개 범위
        </span>
        <SegmentedControl
          label="공개 범위"
          options={[
            { value: 'TEAM', label: '팀' },
            { value: 'PERSONAL', label: '개인' },
          ]}
          value={visibility}
          onChange={setVisibility}
          size="sm"
        />
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex gap-3">
          <DateField
            label="시작"
            value={startDate}
            error={Boolean(periodError)}
            onChange={changePeriod(setStartDate)}
          />
          <DateField
            label="끝"
            value={endDate}
            error={Boolean(periodError)}
            onChange={changePeriod(setEndDate)}
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2 self-start text-[13px] leading-normal text-fg-sub">
          <input
            type="checkbox"
            checked={hasTime}
            onChange={(event) => {
              setHasTime(event.target.checked);
              setPeriodError(undefined);
            }}
            className="size-4 cursor-pointer accent-primary"
          />
          시간 넣기
        </label>

        {hasTime && (
          <div className="flex gap-3">
            <div className="flex-1">
              <Select
                variant="dialog"
                aria-label="시작 시각"
                value={startTime}
                options={TIME_OPTIONS}
                onChange={(event) =>
                  changePeriod(setStartTime)(event.target.value)
                }
              />
            </div>
            <div className="flex-1">
              <Select
                variant="dialog"
                aria-label="종료 시각"
                value={endTime}
                options={TIME_OPTIONS}
                onChange={(event) =>
                  changePeriod(setEndTime)(event.target.value)
                }
              />
            </div>
          </div>
        )}

        {periodError && (
          <p role="alert" className="text-xs leading-normal text-danger">
            {periodError}
          </p>
        )}
      </div>

      <Textarea
        variant="dialog"
        label="메모 (선택)"
        placeholder="메모를 남길 수 있어요"
        rows={3}
        value={memo}
        onChange={(event) => setMemo(event.target.value)}
      />

      <div className="flex justify-end gap-2">
        <Button variant="secondary" size="md" onClick={() => onCancel(isDirty)}>
          취소
        </Button>
        <Button type="submit" size="md" isLoading={isSubmitting}>
          추가
        </Button>
      </div>
    </form>
  );
};

// 12d 일정 추가 창 · 12e 시간 넣기
const ScheduleCreateModal = ({
  isOpen,
  defaultDate,
  onClose,
  onSubmit,
}: ScheduleCreateModalProps) => {
  const titleId = useId();
  const [isDirty, setIsDirty] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  // 창을 열 때마다 입력을 비움
  const [formKey, setFormKey] = useState(0);

  const close = () => {
    setIsConfirmOpen(false);
    setFormKey((key) => key + 1);
    onClose();
  };

  // 작성 중이면 한 번 더 묻고 닫음
  const requestClose = (dirty: boolean) => {
    if (dirty) {
      setIsConfirmOpen(true);
      return;
    }
    close();
  };

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={() => requestClose(isDirty)}
        labelledBy={titleId}
        allowOverflow
        className="w-[428px]"
      >
        <ScheduleForm
          // 창을 닫거나 기본 날짜(보고 있는 달 · 기간)가 바뀌면 입력을 새로 시작
          key={`${formKey}-${defaultDate}`}
          titleId={titleId}
          defaultDate={defaultDate}
          onDirtyChange={setIsDirty}
          onCancel={requestClose}
          onSubmit={(draft) => {
            onSubmit(draft);
            close();
          }}
        />
      </Modal>
      <ConfirmDialog
        isOpen={isConfirmOpen}
        title="작성 중인 내용이 파기됩니다. 취소하시겠습니까?"
        confirmLabel="닫기"
        cancelLabel="계속 쓰기"
        onConfirm={close}
        onCancel={() => setIsConfirmOpen(false)}
      />
    </>
  );
};

export default ScheduleCreateModal;
