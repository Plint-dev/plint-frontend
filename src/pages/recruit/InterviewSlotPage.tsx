import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router';

import LoadingText from '@/components/recruit/LoadingText';
import FormCard, { FIELD_LABEL_CLASS } from '@/components/recruit/FormCard';
import {
  formatDayWithWeekday,
  STAGE_LABEL,
} from '@/components/recruit/recruitLabels';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import SegmentedControl from '@/components/ui/SegmentedControl';
import Select from '@/components/ui/Select';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import PageTop from '@/components/layout/PageTop';
import BackLink from '@/components/ui/BackLink';
import { useMember } from '@/features/auth/member';
import {
  useApplicantMutations,
  useApplication,
} from '@/features/matching/hooks';
import { useCurrentProject } from '@/features/team/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { JOB_LABEL } from '@/types/code';

import type { InterviewMode } from '@/features/matching/types';

const DAY_MS = 24 * 60 * 60 * 1000;

// 내일부터 14일 (이 기기 날짜 기준)
const dateOptions = () => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return Array.from({ length: 14 }, (_, index) => {
    const date = new Date(today.getTime() + (index + 1) * DAY_MS);
    const value = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    return { value, label: formatDayWithWeekday(value) };
  });
};

// 09:00 ~ 22:00 시작 시각 (30분 단위)
const START_TIMES = Array.from({ length: 27 }, (_, index) => {
  const minutes = 9 * 60 + index * 30;
  return `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
});

const addMinutes = (time: string, minutes: number) => {
  const [hour, minute] = time.split(':').map(Number);
  const total = hour * 60 + minute + minutes;
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

// 서울 시각으로 보냄 (서버 OffsetDateTime)
const toStartAt = ({ date, start }: Slot) => `${date}T${start}:00+09:00`;

interface Slot {
  date: string;
  start: string;
}

const MAX_SLOTS = 5;

// 17f 면접 시간 열기 (서류 통과한 지원자에게 고를 시간을 보냄, MAT-18)
const InterviewSlotPage = () => {
  const { applicantId } = useParams();
  const applicationId = Number(applicantId);
  const navigate = useNavigate();
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const { team } = useMember();
  const { project } = useCurrentProject();
  const applicationQuery = useApplication(
    Number.isNaN(applicationId) ? undefined : applicationId,
  );
  const application = applicationQuery.data;
  const { openInterviewSlots } = useApplicantMutations(
    team.teamId,
    application?.postId ?? 0,
  );
  const [DATE_OPTIONS] = useState(dateOptions);

  const [slots, setSlots] = useState<Slot[]>([
    { date: DATE_OPTIONS[1].value, start: '15:00' },
    { date: DATE_OPTIONS[2].value, start: '11:00' },
    { date: DATE_OPTIONS[5].value, start: '19:00' },
  ]);
  const [duration, setDuration] = useState<'30' | '45' | '60'>('30');
  const [place, setPlace] = useState<InterviewMode>('ONLINE');
  const [location, setLocation] = useState('');
  const [error, setError] = useState<string>();
  const isSending = openInterviewSlots.isPending;

  if (Number.isNaN(applicationId)) return <Navigate to="/recruit" replace />;
  if (applicationQuery.isPending) {
    return <LoadingText>지원서를 불러오는 중이에요…</LoadingText>;
  }
  if (applicationQuery.isError) {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-center">
        <p className="text-sm text-fg-sub">
          {getErrorMessage(applicationQuery.error)}
        </p>
        <Button variant="outline" onClick={() => navigate('/recruit')}>
          팀원 모집으로
        </Button>
      </div>
    );
  }
  const name = application?.profile.name ?? '';
  // 이 지원서의 공고 상세(지원자 목록)로 돌아감
  const postPath = application
    ? `/recruit/posts/${application.postId}`
    : '/recruit';
  const stage = application?.status ?? 'APPLIED';

  const minutes = Number(duration);
  const timeOptions = START_TIMES.map((start) => ({
    value: start,
    label: `${start} ~ ${addMinutes(start, minutes)}`,
  }));
  const slotLabel = (slot: Slot) =>
    `${DATE_OPTIONS.find((option) => option.value === slot.date)?.label} ${slot.start}`;

  const updateSlot = (index: number, patch: Partial<Slot>) => {
    setSlots(
      slots.map((slot, i) => (i === index ? { ...slot, ...patch } : slot)),
    );
    setError(undefined);
  };

  const handleSend = () => {
    if (isSending) return;
    if (slots.length === 0) {
      setError('면접 시간을 1개 이상 넣어 주세요.');
      return;
    }
    const keys = slots.map((slot) => `${slot.date} ${slot.start}`);
    if (new Set(keys).size !== keys.length) {
      setError('같은 시간이 두 번 들어 있어요.');
      return;
    }
    if (!location.trim()) {
      setError(
        place === 'ONLINE'
          ? '화상 링크를 넣어 주세요.'
          : '면접 장소를 넣어 주세요.',
      );
      return;
    }
    openInterviewSlots.mutate(
      {
        applicationId,
        body: {
          projectId: project?.projectId,
          slots: slots.map(toStartAt),
          durationMin: Number(duration) as 30 | 45 | 60,
          mode: place,
          location: location.trim(),
        },
      },
      {
        onSuccess: ({ warnings }) => {
          showToast({ message: `${name} 님에게 면접 시간을 보냈어요` });
          // 팀 일정과 겹쳐도 열 수 있어서 열린 뒤 알려 줌
          if (warnings.length > 0) {
            showToast({
              type: 'info',
              message: `팀 일정과 겹치는 시간이 있어요: ${warnings
                .map(
                  (warning) =>
                    `${slotLabel(slots[warning.slotIndex])} ${warning.conflict}`,
                )
                .join(', ')}`,
            });
          }
          navigate(postPath, { replace: true });
        },
        onError: showApiError,
      },
    );
  };

  return (
    <div className="flex flex-col gap-5">
      <PageTop>
        <BackLink to={postPath}>
          팀원 모집 · {name} · {application ? JOB_LABEL[application.role] : ''}{' '}
          · {stage === 'DRAFT' ? '' : STAGE_LABEL[stage]}
        </BackLink>
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          면접 시간 열기
        </h1>
      </PageTop>

      <div className="flex items-start gap-4">
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <FormCard title="가능한 시간">
            <ul className="flex flex-col gap-2">
              {slots.map((slot, index) => (
                <li key={index} className="flex flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <div className="flex-1">
                      <Select
                        variant="dialog"
                        aria-label={`면접 날짜 ${index + 1}`}
                        value={slot.date}
                        options={DATE_OPTIONS}
                        onChange={(event) =>
                          updateSlot(index, { date: event.target.value })
                        }
                      />
                    </div>
                    <div className="w-[172px]">
                      <Select
                        variant="dialog"
                        aria-label={`면접 시간 ${index + 1}`}
                        value={slot.start}
                        options={timeOptions}
                        onChange={(event) =>
                          updateSlot(index, { start: event.target.value })
                        }
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setSlots(slots.filter((_, i) => i !== index))
                      }
                      className="w-12 cursor-pointer text-[13px] text-fg-sub hover:text-fg"
                    >
                      삭제
                    </button>
                  </div>
                </li>
              ))}
            </ul>
            {slots.length < MAX_SLOTS && (
              <button
                type="button"
                onClick={() =>
                  setSlots([
                    ...slots,
                    { date: DATE_OPTIONS[0].value, start: '10:00' },
                  ])
                }
                className="cursor-pointer self-start text-[13px] leading-normal font-medium text-primary"
              >
                + 시간 추가
              </button>
            )}
            <hr className="border-line" />
            <div className="flex flex-col gap-2">
              <span aria-hidden="true" className={FIELD_LABEL_CLASS}>
                면접 길이
              </span>
              <SegmentedControl
                label="면접 길이"
                options={[
                  { value: '30' as const, label: '30분' },
                  { value: '45' as const, label: '45분' },
                  { value: '60' as const, label: '60분' },
                ]}
                value={duration}
                onChange={setDuration}
                size="sm"
              />
            </div>
          </FormCard>

          <FormCard title="장소 또는 화상 링크">
            <SegmentedControl
              label="면접 방식"
              options={[
                { value: 'ONLINE', label: '화상' },
                { value: 'OFFLINE', label: '오프라인' },
              ]}
              value={place}
              onChange={(value) => {
                setPlace(value);
                setLocation('');
              }}
              size="sm"
            />
            <Input
              variant="dialog"
              label={place === 'ONLINE' ? '화상 링크' : '장소'}
              placeholder={
                place === 'ONLINE'
                  ? 'https://meet.example.com/...'
                  : '예: 성수동 공유 오피스 3층 회의실'
              }
              value={location}
              onChange={(event) => {
                setLocation(event.target.value);
                setError(undefined);
              }}
            />
          </FormCard>
        </div>

        <aside className="flex w-[300px] shrink-0 flex-col gap-3 rounded-xl bg-subtle px-4 pt-5 pb-4">
          <h2 className="text-sm leading-normal font-semibold">
            지원자에게 가는 메일
          </h2>
          <p className="rounded-lg bg-surface px-3 py-2.5 text-xs leading-relaxed whitespace-pre-line">
            {`${name} 님, ${team.teamName} 서류를 통과했어요.\n아래에서 가능한 면접 시간 하나를 골라 주세요.\n· ${slots.map(slotLabel).join(' · ')}\n[면접 시간 고르기]`}
          </p>
          <p className="text-xs leading-normal text-fg-muted">
            연락은 메일로만 해요 (서비스 안 메시지 없음)
          </p>
        </aside>
      </div>

      {error && (
        <p
          role="alert"
          className="text-right text-xs leading-normal text-danger"
        >
          {error}
        </p>
      )}
      <div className="flex justify-end gap-2">
        <Button
          variant="secondary"
          size="lg"
          onClick={() => navigate(postPath)}
        >
          취소
        </Button>
        <Button size="lg" isLoading={isSending} onClick={handleSend}>
          시간 열고 메일 보내기
        </Button>
      </div>
    </div>
  );
};

export default InterviewSlotPage;
