import { useId } from 'react';

import { formatWithWeekday } from '@/components/schedule/scheduleDate';
import Button from '@/components/ui/Button';
import Modal from '@/components/ui/Modal';

import type { CalendarEvent } from '@/features/schedule/types';

interface ScheduleEventDetailProps {
  event: CalendarEvent | null;
  onClose: () => void;
}

const formatWhen = (event: CalendarEvent) => {
  const start = formatWithWeekday(event.startDate);
  const end = formatWithWeekday(event.endDate);
  const days = event.startDate === event.endDate ? start : `${start} ~ ${end}`;
  return event.startTime
    ? `${days} ${event.startTime} ~ ${event.endTime}`
    : days;
};

// 남이 추가한 팀 일정 보기 (고치기 · 지우기는 추가한 사람만)
const ScheduleEventDetail = ({ event, onClose }: ScheduleEventDetailProps) => {
  const titleId = useId();
  return (
    <Modal
      isOpen={event !== null}
      onClose={onClose}
      labelledBy={titleId}
      className="flex w-[420px] flex-col gap-4"
    >
      {event && (
        <>
          <h2 id={titleId} className="text-xl leading-normal font-semibold">
            {event.title}
          </h2>
          {/* 선택 칸(장소 · 메모)은 비어 있어도 줄을 두고 - 로 */}
          <dl className="grid grid-cols-[64px_1fr] gap-x-3 gap-y-2 text-[13px] leading-normal">
            <dt className="text-fg-sub">일시</dt>
            <dd>{formatWhen(event)}</dd>
            <dt className="text-fg-sub">장소</dt>
            <dd className="break-all">{event.location ?? '-'}</dd>
            <dt className="text-fg-sub">작성자</dt>
            <dd>{event.ownerName}</dd>
            <dt className="text-fg-sub">메모</dt>
            <dd className="break-keep whitespace-pre-wrap">
              {event.memo ?? '-'}
            </dd>
          </dl>
          <div className="flex justify-end pt-1">
            <Button variant="secondary" onClick={onClose}>
              닫기
            </Button>
          </div>
        </>
      )}
    </Modal>
  );
};

export default ScheduleEventDetail;
