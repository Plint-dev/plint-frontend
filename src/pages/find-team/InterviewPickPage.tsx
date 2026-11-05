import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';

import Button from '@/components/ui/Button';
import useToast from '@/components/ui/useToast';
import { cn } from '@/lib/cn';
import {
  MOCK_INTERVIEW_INFO,
  MOCK_INTERVIEW_OPTIONS,
  MOCK_MY_APPLICATIONS,
} from '@/mocks/findTeam';
import { JOB_LABEL } from '@/types/code';

// 18f 팀 찾기 · 면접 시간 선택
const InterviewPickPage = () => {
  const { applicationId } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  // TODO: 면접 시간 조회 · 확정 API 연결. 그새 다른 사람이 고른 시간이면 다시 고르게 안내
  const application = MOCK_MY_APPLICATIONS.find(
    (item) => String(item.id) === applicationId,
  );
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // 면접 시간을 골라야 하는 지원서만 (불합격 · 취소 · 아직 서류 검토 중이면 지원 현황으로)
  if (!application?.needsAction)
    return <Navigate to="/find-team/applications" replace />;
  const selected = MOCK_INTERVIEW_OPTIONS.find(
    (option) => option.id === selectedId,
  );

  return (
    <div className="mx-auto flex w-[460px] max-w-full flex-col gap-5">
      <Link
        to="/find-team/applications"
        className="self-start text-[13px] leading-normal text-fg-sub hover:text-fg"
      >
        ← 내 지원 현황
      </Link>
      <div className="flex flex-col gap-1">
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          면접 시간 선택
        </h1>
        <p className="text-[13px] leading-normal text-fg-sub">
          {application.teamName} · {application.projectName} ·{' '}
          {JOB_LABEL[application.job]}
        </p>
      </div>

      <section className="flex flex-col gap-3 rounded-xl bg-subtle px-4 pt-5 pb-4">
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
          {MOCK_INTERVIEW_OPTIONS.map((option) => {
            const isSelected = option.id === selectedId;
            return (
              <label
                key={option.id}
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
                  onChange={() => setSelectedId(option.id)}
                  className="size-4 cursor-pointer accent-primary"
                />
                <span className={cn(isSelected && 'font-semibold')}>
                  {option.label}
                </span>
                <span>{option.time}</span>
                {isSelected && (
                  <span className="ml-auto text-xs font-medium text-primary">
                    선택함
                  </span>
                )}
              </label>
            );
          })}
        </div>
        <dl className="grid grid-cols-[76px_1fr] gap-y-1.5 border-t border-line pt-3 text-[13px] leading-normal">
          <dt className="text-fg-sub">방식</dt>
          <dd>{MOCK_INTERVIEW_INFO.method}</dd>
          <dt className="text-fg-sub">길이</dt>
          <dd>{MOCK_INTERVIEW_INFO.duration}</dd>
          <dt className="text-fg-sub">함께하는 사람</dt>
          <dd>{MOCK_INTERVIEW_INFO.interviewers}</dd>
        </dl>
        <p className="rounded-lg bg-surface px-3 py-2.5 text-xs leading-normal text-fg-sub">
          확정하면 화상 링크가 메일로 가요. 시간을 바꾸려면 팀에 메일로 알려
          주세요
        </p>
        <Button
          size="lg"
          className="w-full"
          disabled={!selected}
          isLoading={isSubmitting}
          onClick={() => {
            if (!selected) return;
            setIsSubmitting(true);
            showToast({
              message: `${selected.label} ${selected.time.split(' ')[0]} 면접으로 확정했어요`,
            });
            navigate('/find-team/applications', { replace: true });
          }}
        >
          {selected
            ? `${selected.label} ${selected.time.split(' ')[0]}으로 확정`
            : '시간을 골라 주세요'}
        </Button>
      </section>
    </div>
  );
};

export default InterviewPickPage;
