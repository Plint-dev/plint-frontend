import { Fragment, useState } from 'react';
import { useNavigate } from 'react-router';

import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import useToast from '@/components/ui/useToast';
import { cn } from '@/lib/cn';
import { MOCK_MY_APPLICATIONS } from '@/mocks/findTeam';
import { JOB_LABEL } from '@/types/code';

import type { MyApplication } from '@/mocks/findTeam';

// 지원 → 서류 통과 → 면접 → 합격(불합격)
const STEPS = ['APPLIED', 'SCREENED', 'INTERVIEW', 'ACCEPTED'] as const;
const STEP_LABEL: Record<(typeof STEPS)[number], string> = {
  APPLIED: '지원',
  SCREENED: '서류 통과',
  INTERVIEW: '면접',
  ACCEPTED: '합격',
};

const StepTrail = ({ application }: { application: MyApplication }) => {
  if (application.status === 'CANCELED') {
    return <p className="text-xs leading-normal text-fg-sub">지원 취소</p>;
  }
  const isRejected = application.status === 'REJECTED';
  // 불합격이면 서류 통과 단계에서 떨어진 것으로 보여 줌 (TODO: 서버가 떨어진 단계를 주면 그 값으로)
  const reached = isRejected
    ? 1
    : STEPS.indexOf(application.status as (typeof STEPS)[number]);
  return (
    <p className="flex items-center gap-1.5 text-xs leading-normal">
      {STEPS.map((step, index) => {
        // 불합격은 떨어진 단계 자리에 표시
        const label =
          isRejected && index === reached ? '불합격' : STEP_LABEL[step];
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
                isCurrent && (isRejected ? 'text-danger' : 'text-primary'),
                !isDone && !isCurrent && 'text-fg-disabled',
              )}
            >
              {label}
            </span>
          </Fragment>
        );
      })}
    </p>
  );
};

// 18e 팀 찾기 · 내 지원 현황
const MyApplicationsPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  // TODO: 내 지원 현황 API 연결
  const [applications, setApplications] = useState(MOCK_MY_APPLICATIONS);
  const [cancelTarget, setCancelTarget] = useState<MyApplication | null>(null);

  const isActive = (application: MyApplication) =>
    application.status !== 'REJECTED' && application.status !== 'CANCELED';

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1">
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          내 지원 현황
        </h1>
        <p className="text-[13px] leading-normal text-fg-sub">
          지원 {applications.length}건
        </p>
      </div>

      {applications.length === 0 ? (
        <p className="rounded-xl bg-subtle py-16 text-center text-sm leading-normal text-fg-sub">
          아직 지원한 공고가 없어요
        </p>
      ) : (
        <ul className="flex flex-col overflow-hidden rounded-xl bg-subtle">
          {applications.map((application) => (
            <li
              key={application.id}
              className={cn(
                'flex items-center gap-4 border-b border-line px-4 py-4 last:border-b-0',
                application.needsAction && 'bg-conflict-soft',
              )}
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                <span
                  className={cn(
                    'text-sm leading-normal font-semibold',
                    !isActive(application) && 'text-fg-sub',
                  )}
                >
                  {application.teamName} · {application.projectName} ·{' '}
                  {JOB_LABEL[application.job]}
                </span>
                <StepTrail application={application} />
                <p
                  className={cn(
                    'text-xs leading-normal',
                    application.needsAction ? 'text-conflict' : 'text-fg-sub',
                  )}
                >
                  {application.needsAction ?? application.note}
                </p>
              </div>
              {application.needsAction && (
                <span className="flex items-center gap-1 text-xs leading-normal font-medium text-conflict">
                  <span
                    aria-hidden="true"
                    className="size-1.5 rounded-full bg-conflict"
                  />
                  할 일 있음
                </span>
              )}
              {isActive(application) && (
                <button
                  type="button"
                  onClick={() => setCancelTarget(application)}
                  className="cursor-pointer text-[13px] leading-normal font-medium text-primary"
                >
                  지원 취소
                </button>
              )}
              {application.needsAction && (
                <Button
                  size="lg"
                  onClick={() =>
                    navigate(
                      `/find-team/applications/${application.id}/interview`,
                    )
                  }
                >
                  면접 시간 고르기
                </Button>
              )}
              {application.status === 'CANCELED' && (
                <button
                  type="button"
                  onClick={() =>
                    navigate(`/find-team/posts/${application.postId}/apply`)
                  }
                  className="cursor-pointer text-[13px] leading-normal font-medium text-primary"
                >
                  다시 지원하기
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        isOpen={Boolean(cancelTarget)}
        type="danger"
        title="지원을 취소할까요?"
        description="팀이 보던 지원서가 사라져요. 마감 전이면 다시 지원할 수 있어요."
        target={
          cancelTarget &&
          `${cancelTarget.teamName} · ${cancelTarget.projectName}`
        }
        confirmLabel="지원 취소"
        cancelLabel="닫기"
        onConfirm={() => {
          if (!cancelTarget) return;
          // TODO: 지원 취소 API 연결
          setApplications(
            applications.map((item) =>
              item.id === cancelTarget.id
                ? {
                    ...item,
                    status: 'CANCELED',
                    needsAction: undefined,
                    note: '방금 내가 취소했어요',
                  }
                : item,
            ),
          );
          setCancelTarget(null);
          showToast({ message: '지원을 취소했어요' });
        }}
        onCancel={() => setCancelTarget(null)}
      />
    </div>
  );
};

export default MyApplicationsPage;
