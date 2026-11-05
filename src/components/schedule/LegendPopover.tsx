import ScheduleKindSwatch from '@/components/schedule/ScheduleKindSwatch';
import {
  SCHEDULE_KIND,
  SCHEDULE_KINDS,
} from '@/components/schedule/scheduleLabels';
import Popover from '@/components/ui/Popover';

interface LegendPopoverProps {
  isOpen: boolean;
  hasTasks: boolean;
  onToggle: () => void;
  onClose: () => void;
}

const DESCRIPTION: Record<string, string> = {
  VERSION: '기획서 새 버전이 생긴 날. 누르면 버전 비교로',
  DECISION_DONE: '이슈를 결정한 날. 누르면 이슈 상세로',
  DECISION_DUE: '이슈 결정 기한. 누르면 이슈 상세로',
  TEAM: '회의 · 멘토링 · 제출처럼 팀 전체에 보이는 일정',
  PERSONAL: '나에게만 보이는 일정',
  INTERVIEW: '지원자 면접이 확정된 시간',
};

// 표시 방식: 일정 상자 모양 · 색이 뜻하는 것
const LegendPopover = ({
  isOpen,
  hasTasks,
  onToggle,
  onClose,
}: LegendPopoverProps) => (
  <Popover
    isOpen={isOpen}
    onClose={onClose}
    panelClassName="right-0 w-[300px] gap-2.5 p-4"
    trigger={
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={onToggle}
        className="flex cursor-pointer items-center gap-1 text-[13px] leading-normal text-fg-sub"
      >
        <span
          aria-hidden="true"
          className="flex size-3 items-center justify-center rounded-full border border-current text-[8px] leading-none"
        >
          i
        </span>
        표시 방식
      </button>
    }
  >
    <p className="text-[13px] leading-normal font-semibold">표시 방식</p>
    <ul className="flex flex-col gap-2 text-xs leading-normal">
      {SCHEDULE_KINDS.map((kind) => (
        <li key={kind} className="flex items-start gap-2">
          <span className="mt-0.5">
            <ScheduleKindSwatch kind={kind} />
          </span>
          <span>
            <span className="font-medium">{SCHEDULE_KIND[kind].label}</span>
            <span className="text-fg-sub"> · {DESCRIPTION[kind]}</span>
          </span>
        </li>
      ))}
      {hasTasks && (
        <>
          <li className="flex items-start gap-2">
            <span
              aria-hidden="true"
              className="mt-0.5 h-3 w-4 shrink-0 rounded-[3px] border border-primary bg-surface"
            />
            <span>
              <span className="font-medium">태스크</span>
              <span className="text-fg-sub"> · 시작일부터 종료일까지 막대</span>
            </span>
          </li>
          <li className="flex items-start gap-2">
            <span
              aria-hidden="true"
              className="mt-0.5 h-3 w-4 shrink-0 rounded-[3px] border border-dashed border-conflict bg-surface"
            />
            <span>
              <span className="font-medium">잠긴 태스크</span>
              <span className="text-fg-sub">
                {' '}
                · 선행 이슈 결정 전이라 시작 못 함
              </span>
            </span>
          </li>
        </>
      )}
    </ul>
  </Popover>
);

export default LegendPopover;
