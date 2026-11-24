import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import AiJudgeSection from '@/components/issue/AiJudgeSection';
import DecisionForm from '@/components/issue/DecisionForm';
import IssueInfoPanel from '@/components/issue/IssueInfoPanel';
import {
  DECISION_LABEL,
  DETECT_TYPE,
  ISSUE_TYPE_LABEL,
  SEVERITY,
  STATUS,
  isPendingStatus,
  toConflictType,
  toDecisionResult,
} from '@/components/issue/issueLabels';
import OpinionForm from '@/components/issue/OpinionForm';
import OpinionList from '@/components/issue/OpinionList';
import OpinionRequestList from '@/components/issue/OpinionRequestList';
import OpinionRequestModal from '@/components/issue/OpinionRequestModal';
import Button from '@/components/ui/Button';
import StatusDot from '@/components/ui/StatusDot';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import PageTop from '@/components/layout/PageTop';
import { useMember } from '@/features/auth/member';
import {
  useDecideIssue,
  useEditOpinion,
  useIssue,
  useIssueOptions,
  useOpinionCandidates,
  useRequestOpinions,
  useRetryIssueOptions,
  useUpdateIssue,
  useWriteOpinion,
} from '@/features/issue/hooks';
import { useCurrentProject, useTeamMembers } from '@/features/team/hooks';
import { getErrorMessage, isApiError } from '@/lib/apiError';
import { daysUntil, formatMonthDay, toSeoulDate } from '@/lib/date';

import type { DecisionDraft } from '@/components/issue/DecisionForm';
import type {
  IssueUpdateRequest,
  OpinionRequestCreate,
} from '@/features/issue/types';
import type { IssueOpinion } from '@/components/issue/OpinionList';
import BackLink from '@/components/ui/BackLink';

const SECTION_TITLE = 'text-[15px] leading-normal font-semibold';

// 09b 이슈 상세 (관리자) · 09h · 09i (관리자 아닌 멤버: 의견 작성 · 수정)
// 같은 화면에서 다른 이슈로 옮기면 상세 · AI 판단 상태를 그 이슈 기준으로 새로 시작
const IssueDetailPage = () => {
  const { issueId } = useParams();
  return <IssueDetailContent key={issueId} issueId={Number(issueId)} />;
};

const IssueDetailContent = ({ issueId }: { issueId: number }) => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const { team } = useMember();
  const { isAdmin } = team;
  const { project } = useCurrentProject();
  const issueQuery = useIssue(issueId);
  const projectId = project?.projectId;
  const updateIssue = useUpdateIssue(issueId, projectId);
  const requestOpinions = useRequestOpinions(issueId, projectId);
  const writeOpinion = useWriteOpinion(issueId, projectId);
  const editOpinion = useEditOpinion(issueId, projectId);
  const decideIssue = useDecideIssue(issueId, projectId);
  // AI 관점 · 참고 선택지 (처음 열면 만들기 시작, 실패해도 결정은 막지 않음)
  const optionsQuery = useIssueOptions(issueId);
  const retryOptions = useRetryIssueOptions(issueId);
  // 담당자를 바꿀 수 있는 관리자에게만 팀원 목록이 필요
  const membersQuery = useTeamMembers(team.teamId, isAdmin);
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  const [requestKey, setRequestKey] = useState(0);
  const candidatesQuery = useOpinionCandidates(issueId, isRequestOpen);

  if (issueQuery.isPending) return null;
  if (issueQuery.isError) {
    const isNotFound = isApiError(issueQuery.error, 'ISSUE_404_NOT_FOUND');
    return (
      <div className="flex flex-col items-start gap-3 py-16 leading-normal">
        <p className="text-sm font-semibold">
          {isNotFound
            ? '이슈를 찾을 수 없어요'
            : getErrorMessage(issueQuery.error)}
        </p>
        {isNotFound ? (
          <Link to="/issues" className="text-[13px] font-medium text-primary">
            이슈 · 결정 목록으로
          </Link>
        ) : (
          <Button variant="outline" onClick={() => void issueQuery.refetch()}>
            다시 시도
          </Button>
        )}
      </div>
    );
  }

  const issue = issueQuery.data;
  const isPending = isPendingStatus(issue.status);
  const decisionResult = toDecisionResult(issue.decision?.result);
  const detectType = toConflictType(issue.detectType);
  const dDay = issue.deadline ? daysUntil(issue.deadline) : null;
  const opinions: IssueOpinion[] = issue.opinions.items.map((opinion) => ({
    id: opinion.opinionId,
    requestId: opinion.opinionRequestId,
    name: opinion.name,
    jobs: opinion.jobs,
    date: formatMonthDay(opinion.answeredAt.slice(0, 10)),
    body: opinion.body,
    isMine: opinion.editable,
  }));
  const options = optionsQuery.data;

  const handleUpdate = (request: IssueUpdateRequest) =>
    updateIssue.mutate(request, {
      onError: showApiError,
    });

  const handleRequest = (request: OpinionRequestCreate) => {
    const candidates = candidatesQuery.data;
    const names = [
      ...(candidates?.recommended ?? []),
      ...(candidates?.members ?? []),
    ]
      .filter((member) => request.userIds.includes(member.userId))
      .map((member) => member.name)
      .join(', ');
    requestOpinions.mutate(request, {
      onSuccess: () => {
        setIsRequestOpen(false);
        showToast({
          message: request.deadline
            ? `${names} 님에게 의견을 요청했어요 (${formatMonthDay(request.deadline)}까지)`
            : `${names} 님에게 의견을 요청했어요`,
        });
      },
      onError: showApiError,
    });
  };

  const handleOpinionSubmit = (body: string) =>
    writeOpinion.mutate(body, {
      onSuccess: () => showToast({ message: '의견을 보냈어요' }),
      onError: showApiError,
    });
  const handleOpinionEdit = async (opinionId: number, body: string) => {
    try {
      await editOpinion.mutateAsync({ opinionId, body });
      showToast({ message: '의견을 고쳤어요' });
    } catch (error) {
      showApiError(error);
      throw error;
    }
  };

  // 승인 + 수정안이면 서버가 원문에 반영 (원문 반영은 백엔드 준비 중)
  const handleDecide = ({ result, reason, change }: DecisionDraft) =>
    decideIssue.mutate(
      {
        result,
        reason,
        changes: change
          ? [
              {
                requirementId: change.requirementId,
                afterText: change.afterText,
              },
            ]
          : undefined,
      },
      {
        onSuccess: () => {
          showToast({
            message: change?.isChanged
              ? `${issue.label} 이슈를 ${DECISION_LABEL[result]}했어요. ${change.label} 수정안을 저장했어요.`
              : `${issue.label} 이슈를 ${DECISION_LABEL[result]}했어요`,
          });
          navigate('/issues');
        },
        onError: showApiError,
      },
    );

  const myAnswerRow = issue.myRequest && {
    label: '내 답변',
    value: issue.myRequest.answered ? (
      '보냄'
    ) : (
      <span className="text-conflict">
        아직
        {issue.myRequest.deadline &&
          ` · ${formatMonthDay(issue.myRequest.deadline)}까지`}
      </span>
    ),
  };

  return (
    <div className="flex flex-col gap-6">
      <PageTop gap={6}>
        <BackLink to="/issues">이슈 · 결정</BackLink>

        <div className="flex flex-col gap-4">
          {/* 이슈 번호는 제목 앞에 흐리게 (목록 번호 칸과 같은 I-번호) */}
          <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
            <span className="mr-2 text-fg-muted">{issue.label}</span>{' '}
            {issue.title}
          </h1>
          <div className="flex flex-wrap items-center gap-2.5">
            {detectType && (
              <StatusDot
                color={DETECT_TYPE[detectType].color}
                label={DETECT_TYPE[detectType].label}
              />
            )}
            {issue.severity && (
              <StatusDot
                color={SEVERITY[issue.severity].color}
                label={SEVERITY[issue.severity].label}
              />
            )}
            <StatusDot color="gray" label={ISSUE_TYPE_LABEL[issue.issueType]} />
            {isPending && dDay !== null && dDay <= 0 && (
              <span className="rounded bg-conflict px-2 py-0.5 text-xs leading-normal font-medium text-white">
                {dDay === 0 ? '오늘 마감' : '기한 지남'}
              </span>
            )}
          </div>
        </div>
      </PageTop>

      <div className="flex items-start gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-10">
          <section className="flex flex-col gap-3">
            <h2 className={SECTION_TITLE}>쟁점</h2>
            {(issue.summary ?? issue.description) && (
              <p className="text-sm leading-normal whitespace-pre-wrap">
                {issue.summary ?? issue.description}
              </p>
            )}
            {issue.summary && issue.description && (
              <p className="text-[13px] leading-normal whitespace-pre-wrap text-fg-sub">
                {issue.description}
              </p>
            )}
            {issue.quote && (
              <div className="flex flex-col gap-1.5 rounded-lg bg-fill px-3 py-2 text-[13px] leading-normal">
                <p>{issue.quote.text}</p>
                {issue.quote.proposedText && (
                  <p className="text-primary">→ {issue.quote.proposedText}</p>
                )}
              </div>
            )}
            {issue.requirements.map((requirement) => (
              <p
                key={requirement.requirementId}
                className="rounded-lg bg-fill px-3 py-2 text-[13px] leading-normal"
              >
                {requirement.label} {requirement.text}
              </p>
            ))}
          </section>

          {options && (
            <AiJudgeSection
              status={options.status}
              perspectives={options.perspectives}
              options={options.items}
              isRetrying={retryOptions.isPending}
              onRetry={() =>
                options.jobId !== null &&
                retryOptions.mutate(options.jobId, { onError: showApiError })
              }
            />
          )}

          <section className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className={SECTION_TITLE}>
                의견 {issue.opinions.answered}/
                {Math.max(issue.opinions.requested, issue.opinions.answered)}
              </h2>
              {issue.permissions.canRequestOpinion && isPending && (
                <Button
                  variant="outline-primary"
                  size="sm"
                  onClick={() => {
                    setRequestKey(requestKey + 1);
                    setIsRequestOpen(true);
                  }}
                >
                  + 의견 요청
                </Button>
              )}
            </div>
            {/* 요청마다 그 요청에 대한 답을 바로 아래에 (요청이 없으면 빈 안내) */}
            {issue.opinions.requests.length > 0 ? (
              <OpinionRequestList
                requests={issue.opinions.requests}
                renderAnswers={(opinionRequestId) => {
                  const answers = opinions.filter(
                    (opinion) => opinion.requestId === opinionRequestId,
                  );
                  return (
                    answers.length > 0 && (
                      <OpinionList
                        opinions={answers}
                        canEdit={isPending}
                        onEdit={handleOpinionEdit}
                      />
                    )
                  );
                }}
              />
            ) : (
              <OpinionList
                opinions={opinions}
                canEdit={isPending}
                onEdit={handleOpinionEdit}
              />
            )}
          </section>

          {/* 의견 요청을 받은 멤버만, 보내기 전까지 */}
          {issue.permissions.canWriteOpinion &&
            issue.myRequest &&
            !issue.myRequest.answered &&
            isPending && (
              <OpinionForm
                request={{
                  requester: issue.myRequest.requestedBy,
                  deadline: issue.myRequest.deadline
                    ? formatMonthDay(issue.myRequest.deadline)
                    : '미정',
                  content: issue.myRequest.content ?? '',
                }}
                onSubmit={handleOpinionSubmit}
                isSubmitting={writeOpinion.isPending}
              />
            )}

          {/* 결정 내용 · 사유 (보류는 다시 결정할 수 있어 아래에 결정 칸이 이어짐) */}
          {issue.decision && (
            <section className="flex flex-col gap-3">
              <h2 className={SECTION_TITLE}>결정</h2>
              <div className="flex flex-col gap-2 rounded-xl border border-line px-4 py-3.5">
                <div className="flex flex-wrap items-center gap-2 text-[13px] leading-normal">
                  {decisionResult ? (
                    <StatusDot
                      color={STATUS[decisionResult].color}
                      label={DECISION_LABEL[decisionResult]}
                    />
                  ) : (
                    <span className="font-medium">{issue.decision.result}</span>
                  )}
                  <span className="text-fg-sub">
                    {issue.decision.decidedBy} ·{' '}
                    {formatMonthDay(toSeoulDate(issue.decision.decidedAt))}
                  </span>
                </div>
                <p className="text-sm leading-normal whitespace-pre-wrap">
                  {issue.decision.reason || '사유 없음'}
                </p>
              </div>
            </section>
          )}

          {isAdmin &&
            isPending &&
            (issue.permissions.canDecide ? (
              <DecisionForm
                requirements={issue.requirements}
                isDeciding={decideIssue.isPending}
                onDecide={handleDecide}
              />
            ) : (
              <p className="rounded-xl bg-subtle px-4 py-3.5 text-[13px] leading-normal text-fg-sub">
                요구사항이 걸린 이슈는 기획 직무 관리자가 결정해요.
              </p>
            ))}

          {!isPending && !issue.decision && (
            <p className="rounded-xl bg-subtle px-4 py-3.5 text-[13px] leading-normal text-fg-sub">
              {STATUS[issue.status].label}된 이슈예요.
            </p>
          )}
        </div>

        {/* 고정된 윗부분 바로 아래(+24px)에 붙어 따라옴 */}
        <div className="sticky top-[calc(var(--page-sticky-top)+var(--page-top-height,0px)+1.5rem)] w-[300px] shrink-0">
          <IssueInfoPanel
            issue={issue}
            opinionRow={
              isAdmin
                ? {
                    label: '요청한 의견',
                    // 1/3만 쓰면 날짜처럼 읽혀 문장으로
                    value: `${issue.opinions.requested}명 중 ${issue.opinions.answered}명 답변`,
                  }
                : (myAnswerRow ?? undefined)
            }
            edit={
              isAdmin && isPending
                ? {
                    members: membersQuery.data ?? [],
                    isSaving: updateIssue.isPending,
                    onChange: handleUpdate,
                  }
                : undefined
            }
          />
        </div>
      </div>

      <OpinionRequestModal
        // 열 때마다 입력을 새로 시작 (창은 닫기만 하고 지우지 않아야 토스트 위치가 따라감)
        key={requestKey}
        isOpen={isRequestOpen}
        issueTitle={issue.title}
        issueDeadline={issue.deadline}
        candidates={candidatesQuery.data}
        isSubmitting={requestOpinions.isPending}
        onClose={() => setIsRequestOpen(false)}
        onSubmit={handleRequest}
      />
    </div>
  );
};

export default IssueDetailPage;
