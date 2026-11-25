import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';

import LoadingText from '@/components/recruit/LoadingText';
import { formatSlot } from '@/components/recruit/recruitLabels';
import Button from '@/components/ui/Button';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import PageTop from '@/components/layout/PageTop';
import BackLink from '@/components/ui/BackLink';
import {
  useInterviewSlots,
  useMyApplications,
  useSelectInterviewSlot,
} from '@/features/matching/hooks';
import { getErrorMessage, isApiError } from '@/lib/apiError';
import { cn } from '@/lib/cn';
import { JOB_LABEL } from '@/types/code';

import type { InterviewMode } from '@/features/matching/types';

const MODE_LABEL: Record<InterviewMode, string> = {
  ONLINE: '화상',
  OFFLINE: '대면',
};

// 18f 팀 찾기 · 면접 시간 선택 (MAT-19 · 20)
const InterviewPickPage = () => {
  const { applicationId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const id = Number(applicationId);
  const isValidId = Number.isInteger(id) && id > 0;
  const applicationsQuery = useMyApplications();
  const slotsQuery = useInterviewSlots(isValidId ? id : undefined);
  const selectSlot = useSelectInterviewSlot(id);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  if (!isValidId) return <Navigate to="/find-team/applications" replace />;
  if (slotsQuery.error) {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-center">
        <p className="text-sm text-fg-sub">
          {getErrorMessage(slotsQuery.error)}
        </p>
        <Button
          variant="outline"
          onClick={() => navigate('/find-team/applications')}
        >
          내 지원 현황으로
        </Button>
      </div>
    );
  }
  const data = slotsQuery.data;
  if (!data || applicationsQuery.isPending) {
    return <LoadingText>면접 시간을 불러오는 중이에요…</LoadingText>;
  }

  const application = applicationsQuery.data?.find(
    (item) => item.applicationId === id,
  );
  const openSlots = data.slots.filter((slot) => slot.status === 'OPEN');
  const picked = data.slots.find((slot) => slot.slotId === data.selectedSlotId);
  const selected = openSlots.find((slot) => slot.slotId === selectedId);
  // 방식 · 길이 · 장소는 한 번에 연 시간끼리 같음
  const info = picked ?? data.slots[0];
  const selectedLabel = selected
    ? formatSlot(selected.startAt, selected.durationMin)
    : '';

  const handleConfirm = () => {
    if (!selected || selectSlot.isPending) return;
    selectSlot.mutate(selected.slotId, {
      onSuccess: () => {
        showToast({ message: `${selectedLabel} 면접으로 확정했어요` });
        navigate('/find-team/applications', { replace: true });
      },
      onError: (error) => {
        // 그새 지난 시간이면 목록을 다시 받아 다른 시간을 고르게 함
        if (isApiError(error, 'MATCH_410_SLOT_EXPIRED')) setSelectedId(null);
        showApiError(error);
      },
    });
  };

  return (
    <div className="mx-auto flex w-[460px] max-w-full flex-col gap-5">
      <PageTop gap={5} bleed>
        <BackLink to="/find-team/applications">내 지원 현황</BackLink>
        <div className="flex flex-col gap-1">
          <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
            면접 시간 선택
          </h1>
          {application && (
            <p className="text-[13px] leading-normal text-fg-sub">
              {application.teamName} · {JOB_LABEL[application.role]}
            </p>
          )}
        </div>
      </PageTop>

      <section className="flex flex-col gap-3 rounded-xl bg-subtle px-4 pt-5 pb-4">
        {picked ? (
          <h2 className="text-sm leading-normal font-semibold">
            {formatSlot(picked.startAt, picked.durationMin)} 면접으로 확정했어요
          </h2>
        ) : openSlots.length === 0 ? (
          <p className="py-6 text-center text-sm leading-normal text-fg-sub">
            고를 수 있는 시간이 없어요. 팀에 메일로 알려 주세요
          </p>
        ) : (
          <>
            <h2
              id="interview-pick-title"
              className="text-sm leading-normal font-semibold"
            >
              가능한 시간 하나를 골라 주세요
            </h2>
            <div
              role="radiogroup"
              aria-labelledby="interview-pick-title"
              className="flex flex-col gap-2"
            >
              {openSlots.map((slot) => {
                const isSelected = slot.slotId === selectedId;
                return (
                  <label
                    key={slot.slotId}
                    className={cn(
                      'flex h-12 cursor-pointer items-center gap-3 rounded-lg border px-3 text-[13px] leading-normal',
                      isSelected
                        ? 'border-primary bg-primary-soft'
                        : 'border-line bg-surface hover:border-border-strong',
                    )}
                  >
                    <input
                      type="radio"
                      name="interview-time"
                      checked={isSelected}
                      onChange={() => setSelectedId(slot.slotId)}
                      className="size-4 cursor-pointer accent-primary"
                    />
                    <span className={cn(isSelected && 'font-semibold')}>
                      {formatSlot(slot.startAt, slot.durationMin)}
                    </span>
                    {isSelected && (
                      <span className="ml-auto text-xs font-medium text-primary">
                        선택함
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          </>
        )}
        {info && (
          <dl className="grid grid-cols-[76px_1fr] gap-y-1.5 border-t border-line pt-3 text-[13px] leading-normal">
            <dt className="text-fg-sub">방식</dt>
            <dd>{MODE_LABEL[info.mode]}</dd>
            <dt className="text-fg-sub">길이</dt>
            <dd>{info.durationMin}분</dd>
            {info.location && (
              <>
                <dt className="text-fg-sub">
                  {info.mode === 'ONLINE' ? '링크' : '장소'}
                </dt>
                <dd className="break-all">{info.location}</dd>
              </>
            )}
          </dl>
        )}
        <p className="rounded-lg bg-surface px-3 py-2.5 text-xs leading-normal text-fg-sub">
          확정하면 팀에 알림이 가요. 시간을 바꾸려면 팀에 메일로 알려 주세요
        </p>
        {!picked && openSlots.length > 0 && (
          <Button
            size="lg"
            className="w-full"
            disabled={!selected}
            isLoading={selectSlot.isPending}
            onClick={handleConfirm}
          >
            {selected ? `${selectedLabel}으로 확정` : '시간을 골라 주세요'}
          </Button>
        )}
      </section>
    </div>
  );
};

export default InterviewPickPage;
