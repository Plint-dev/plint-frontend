import { Fragment, useState } from 'react';
import { useNavigate } from 'react-router';

import LoadingText from '@/components/recruit/LoadingText';
import { formatDayWithWeekday } from '@/components/recruit/recruitLabels';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import PageTop from '@/components/layout/PageTop';
import {
  useApplicationMutations,
  useMyApplications,
} from '@/features/matching/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { cn } from '@/lib/cn';
import { JOB_LABEL } from '@/types/code';

import type {
  ApplicationStatus,
  MyApplication,
} from '@/features/matching/types';

// 지원 → 서류 통과 → 면접 → 합격
const STEPS = ['APPLIED', 'DOC_PASSED', 'INTERVIEW', 'ACCEPTED'] as const;
const STEP_LABEL: Record<(typeof STEPS)[number], string> = {
  APPLIED: '지원',
  DOC_PASSED: '서류 통과',
  INTERVIEW: '면접',
  ACCEPTED: '합격',
};

// 할 일이 없을 때 단계별 안내
const STATUS_NOTE: Record<ApplicationStatus, string> = {
  DRAFT: '임시 저장한 지원서예요. 마감 전에 제출해 주세요',
  APPLIED: '팀이 지원서를 검토하고 있어요',
  DOC_PASSED: '서류를 통과했어요. 팀이 다음 안내를 준비하고 있어요',
  INTERVIEW: '면접 시간이 정해졌어요',
  ACCEPTED: '합격했어요',
  REJECTED: '이번에는 함께하지 못하게 됐어요',
};

const StepTrail = ({ status }: { status: ApplicationStatus }) => {
  if (status === 'DRAFT') {
    return <p className="text-xs leading-normal text-fg-sub">임시 저장</p>;
  }
  // 어느 단계에서 떨어졌는지는 받지 않아 불합격만 표시
  if (status === 'REJECTED') {
    return <p className="text-xs leading-normal text-danger">불합격</p>;
  }
  const reached = STEPS.indexOf(status);
  return (
    <p className="flex items-center gap-1.5 text-xs leading-normal">
      {STEPS.map((step, index) => {
        const isDone = index < reached;
        const isCurrent = index === reached;
        return (
          <Fragment key={step}>
            {index > 0 && (
              <span aria-hidden="true" className="text-fg-disabled">
                →
              </span>
            )}
            <span
              aria-current={isCurrent ? 'step' : undefined}
              className={cn(
                isDone && 'text-success',
                isCurrent && 'text-primary',
                !isDone && !isCurrent && 'text-fg-disabled',
              )}
            >
              {STEP_LABEL[step]}
            </span>
          </Fragment>
        );
      })}
    </p>
  );
};

const actionNote = (application: MyApplication) => {
  const { action } = application;
  if (action?.kind === 'PICK_INTERVIEW') {
    return action.until
      ? `${formatDayWithWeekday(action.until)}까지 면접 시간을 골라 주세요`
      : '면접 시간을 골라 주세요';
  }
  if (action?.kind === 'JOIN_TEAM') return '팀 초대를 수락하고 합류해 주세요';
  return null;
};

// '팀 이름 · 공고 제목 · 역할' (제목이 없으면 '팀 이름 · 역할')
const applicationLabel = (application: MyApplication) =>
  [application.teamName, application.title?.trim(), JOB_LABEL[application.role]]
    .filter(Boolean)
    .join(' · ');

// 18e 팀 찾기 · 내 지원 현황 (MAT-12 · 13)
const MyApplicationsPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const applicationsQuery = useMyApplications();
  const { cancel } = useApplicationMutations();
  const [cancelTarget, setCancelTarget] = useState<MyApplication | null>(null);

  if (applicationsQuery.error) {
    return (
      <div className="flex flex-col items-center gap-3 py-20 text-center">
        <p className="text-sm text-fg-sub">
          {getErrorMessage(applicationsQuery.error)}
        </p>
        <Button
          variant="outline"
          onClick={() => void applicationsQuery.refetch()}
        >
          다시 시도
        </Button>
      </div>
    );
  }
  const applications = applicationsQuery.data;
  if (!applications) {
    return <LoadingText>지원 현황을 불러오는 중이에요…</LoadingText>;
  }

  // 합격하면 취소할 수 없고(MATCH_409_ALREADY_ACCEPTED), 불합격은 취소할 게 없음
  const canCancel = (application: MyApplication) =>
    application.status !== 'ACCEPTED' && application.status !== 'REJECTED';

  return (
    <div className="flex flex-col gap-5">
      <PageTop bleed>
        <div className="flex flex-col gap-1">
          <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
            내 지원 현황
          </h1>
          <p className="text-[13px] leading-normal text-fg-sub">
            지원 {applications.length}건
          </p>
        </div>
      </PageTop>

      {applications.length === 0 ? (
        <p className="rounded-xl bg-subtle py-16 text-center text-sm leading-normal text-fg-sub">
          아직 지원한 공고가 없어요
        </p>
      ) : (
        <ul className="flex flex-col overflow-hidden rounded-xl bg-subtle">
          {applications.map((application) => {
            const note = actionNote(application);
            const { action } = application;
            return (
              <li
                key={application.applicationId}
                className={cn(
                  'flex items-center gap-4 border-b border-line px-4 py-4 last:border-b-0',
                  note && 'bg-conflict-soft',
                )}
              >
                <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                  <span
                    className={cn(
                      'text-sm leading-normal font-semibold',
                      application.status === 'REJECTED' && 'text-fg-sub',
                    )}
                  >
                    {applicationLabel(application)}
                  </span>
                  <StepTrail status={application.status} />
                  <p
                    className={cn(
                      'text-xs leading-normal',
                      note ? 'text-conflict' : 'text-fg-sub',
                    )}
                  >
                    {note ?? STATUS_NOTE[application.status]}
                  </p>
                </div>
                {note && (
                  <span className="flex items-center gap-1 text-xs leading-normal font-medium text-conflict">
                    <span
                      aria-hidden="true"
                      className="size-1.5 rounded-full bg-conflict"
                    />
                    할 일 있음
                  </span>
                )}
                {application.status === 'DRAFT' && (
                  <button
                    type="button"
                    onClick={() =>
                      navigate(`/find-team/posts/${application.postId}/apply`)
                    }
                    className="cursor-pointer text-[13px] leading-normal font-medium text-primary"
                  >
                    이어서 쓰기
                  </button>
                )}
                {canCancel(application) && (
                  <button
                    type="button"
                    onClick={() => setCancelTarget(application)}
                    className="cursor-pointer text-[13px] leading-normal font-medium text-primary"
                  >
                    지원 취소
                  </button>
                )}
                {action?.kind === 'PICK_INTERVIEW' && (
                  <Button
                    size="lg"
                    onClick={() =>
                      navigate(
                        `/find-team/applications/${application.applicationId}/interview`,
                      )
                    }
                  >
                    면접 시간 고르기
                  </Button>
                )}
                {action?.kind === 'JOIN_TEAM' && action.inviteToken && (
                  <Button
                    size="lg"
                    onClick={() => navigate(`/invite/${action.inviteToken}`)}
                  >
                    팀 합류하기
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        type="danger"
        title="지원을 취소할까요?"
        description="팀이 보던 지원서가 사라져요. 마감 전이면 다시 지원할 수 있어요."
        target={cancelTarget && applicationLabel(cancelTarget)}
        confirmLabel="지원 취소"
        cancelLabel="닫기"
        isConfirmDisabled={cancel.isPending}
        onConfirm={() => {
          if (!cancelTarget || cancel.isPending) return;
          cancel.mutate(cancelTarget.applicationId, {
            onSuccess: () => showToast({ message: '지원을 취소했어요' }),
            onError: showApiError,
            onSettled: () => setCancelTarget(null),
          });
        }}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
};

export default MyApplicationsPage;
