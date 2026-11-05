import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';

import ChoiceChips from '@/components/recruit/ChoiceChips';
import FormCard, { FIELD_LABEL_CLASS } from '@/components/recruit/FormCard';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import SegmentedControl from '@/components/ui/SegmentedControl';
import Select from '@/components/ui/Select';
import useToast from '@/components/ui/useToast';
import { MOCK_LAYOUT } from '@/mocks/layout';
import { MOCK_APPLICANTS, MOCK_RECRUIT_TEAM } from '@/mocks/recruit';
import { JOB_LABEL } from '@/types/code';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

// TODO: 오늘 날짜(Asia/Seoul)로 교체. 지금은 목업 기준일
const MOCK_TODAY = Date.UTC(2026, 9, 14);

// 내일부터 14일
const DATE_OPTIONS = Array.from({ length: 14 }, (_, index) => {
  const date = new Date(MOCK_TODAY + (index + 1) * 24 * 60 * 60 * 1000);
  const value = date.toISOString().slice(0, 10);
  return {
    value,
    label: `${date.getUTCMonth() + 1}/${date.getUTCDate()} (${WEEKDAYS[date.getUTCDay()]})`,
  };
});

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

// TODO: 팀 일정 API 연결. 겹치는 일정이 있으면 경고만 하고 그대로 열 수 있음
const TEAM_EVENTS: Record<string, string> = {
  '2026-10-16': '오지수 휴가',
};

interface Slot {
  date: string;
  start: string;
}

const MAX_SLOTS = 5;

// 17f 면접 시간 열기 (서류 통과한 지원자에게 고를 시간을 보냄)
const InterviewSlotPage = () => {
  const { applicantId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  // TODO: 지원자 조회 API 연결
  const applicant = MOCK_APPLICANTS.find(
    (item) => String(item.id) === applicantId,
  );

  const [slots, setSlots] = useState<Slot[]>([
    { date: DATE_OPTIONS[1].value, start: '15:00' },
    { date: DATE_OPTIONS[2].value, start: '11:00' },
    { date: DATE_OPTIONS[5].value, start: '19:00' },
  ]);
  const [duration, setDuration] = useState('30');
  const [interviewers, setInterviewers] = useState<string[]>([
    MOCK_RECRUIT_TEAM.me,
  ]);
  const [place, setPlace] = useState<'VIDEO' | 'OFFLINE'>('VIDEO');
  const [location, setLocation] = useState('');
  const [error, setError] = useState<string>();
  const [isSending, setIsSending] = useState(false);

  // TODO: authStore 연결 후 로그인 사용자 값으로 교체. 대표 관리자만
  if (!MOCK_LAYOUT.isOwner) return <Navigate to="/" replace />;
  if (!applicant) return <Navigate to="/recruit" replace />;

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
    if (interviewers.length === 0) {
      setError('함께 들어갈 팀원을 1명 이상 골라 주세요.');
      return;
    }
    if (!location.trim()) {
      setError(
        place === 'VIDEO'
          ? '화상 링크를 넣어 주세요.'
          : '면접 장소를 넣어 주세요.',
      );
      return;
    }
    // TODO: 면접 시간 열기 API 연결 → 지원자에게 메일
    setIsSending(true);
    showToast({ message: `${applicant.name} 님에게 면접 시간을 보냈어요` });
    navigate('/recruit', { replace: true });
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          면접 시간 열기
        </h1>
        <Link
          to="/recruit"
          className="self-start text-[13px] leading-normal text-fg-sub hover:text-fg"
        >
          ← 팀원 모집 · {applicant.name} · {JOB_LABEL[applicant.job]} · 서류
          통과
        </Link>
      </div>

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
                  {TEAM_EVENTS[slot.date] && (
                    <p className="text-xs leading-normal text-conflict">
                      팀 일정 &quot;{TEAM_EVENTS[slot.date]}&quot;와 겹쳐요.
                      그대로 열 수 있어요.
                    </p>
                  )}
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
                  { value: '30', label: '30분' },
                  { value: '45', label: '45분' },
                  { value: '60', label: '60분' },
                ]}
                value={duration}
                onChange={setDuration}
                size="sm"
              />
            </div>
            <div className="flex flex-col gap-2">
              <span aria-hidden="true" className={FIELD_LABEL_CLASS}>
                함께 들어가는 팀원
              </span>
              <ChoiceChips
                label="함께 들어가는 팀원"
                options={MOCK_RECRUIT_TEAM.members.map((name) => ({
                  value: name,
                  label: name,
                }))}
                values={interviewers}
                onChange={(name) => {
                  setInterviewers(
                    interviewers.includes(name)
                      ? interviewers.filter((item) => item !== name)
                      : [...interviewers, name],
                  );
                  setError(undefined);
                }}
              />
            </div>
          </FormCard>

          <FormCard title="장소 또는 화상 링크">
            <SegmentedControl
              label="면접 방식"
              options={[
                { value: 'VIDEO', label: '화상' },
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
              label={place === 'VIDEO' ? '화상 링크' : '장소'}
              placeholder={
                place === 'VIDEO'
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
            {`${applicant.name} 님, ${MOCK_RECRUIT_TEAM.teamName} 서류를 통과했어요.\n아래에서 가능한 면접 시간 하나를 골라 주세요.\n· ${slots.map(slotLabel).join(' · ')}\n[면접 시간 고르기]`}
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
          onClick={() => navigate('/recruit')}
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
