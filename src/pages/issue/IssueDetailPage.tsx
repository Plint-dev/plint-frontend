import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import AiJudgeSection from '@/components/issue/AiJudgeSection';
import DecisionForm from '@/components/issue/DecisionForm';
import DecisionSummary from '@/components/issue/DecisionSummary';
import IssueMetaLine from '@/components/issue/IssueMetaLine';
import {
  CLOSE_REASON_MESSAGE,
  DECISION_LABEL,
  DETECT_TYPE,
  SECTION_HEAD,
  STATUS,
  isPendingStatus,
  toConflictType,
} from '@/components/issue/issueLabels';
import OpinionForm from '@/components/issue/OpinionForm';
import OpinionList from '@/components/issue/OpinionList';
import OpinionRequestList from '@/components/issue/OpinionRequestList';
import OpinionRequestModal from '@/components/issue/OpinionRequestModal';
import Button from '@/components/ui/Button';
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
import { cn } from '@/lib/cn';
import { formatMonthDay, formatMonthDayTime } from '@/lib/date';

import type { DecisionDraft } from '@/components/issue/DecisionForm';
import type {
  IssueUpdateRequest,
  OpinionRequestCreate,
} from '@/features/issue/types';
import type { IssueOpinion } from '@/components/issue/OpinionList';
import BackLink from '@/components/ui/BackLink';
import RefText from '@/components/common/RefText';
import { RefKnownContext } from '@/components/common/useRefPreview';

// 쟁점의 요구사항: 두 개면 마주 보게 (서로 부딪히는 문장), 그 밖에는 위아래로
const RequirementPair = ({
  requirements,
}: {
  requirements: { requirementId: number; label: string; text: string }[];
}) => {
  if (requirements.length === 0) return null;
  const isPair = requirements.length === 2;
  return (
    <ul
      className={cn(
        'flex rounded-lg border border-line text-sm leading-normal',
        isPair ? 'items-stretch' : 'flex-col divide-y divide-line',
      )}
    >
      {requirements.map((requirement, index) => (
        <li key={requirement.requirementId} className="flex min-w-0 flex-1">
          {isPair && index === 1 && (
            <span aria-hidden="true" className="self-center px-1 text-fg-faint">
              ↔
            </span>
          )}
          <div className="flex min-w-0 flex-1 flex-col gap-0.5 px-4 py-3">
            <span className="font-mono text-xs text-fg-sub">
              {requirement.label}
            </span>
            <p>{requirement.text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
};

// 09b 이슈 상세 (관리자) · 09h · 09i (관리자 아닌 멤버: 의견 작성 · 수정)
// 왼쪽은 읽는 칸(쟁점 · AI 참고 선택지 · 의견), 오른쪽은 할 일 칸(결정 · 의견 작성 · 결정 결과)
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
  const decisionSummary = issue.decision && (
    <DecisionSummary
      key="summary"
      status={issue.status}
      decision={issue.decision}
      hasRequirements={issue.requirements.length > 0}
    />
  );
  const detectType = toConflictType(issue.detectType);
  // 글 안의 R-번호 중 이 이슈에 걸린 요구사항은 서버에 다시 묻지 않음
  const knownRefs = Object.fromEntries(
    issue.requirements.map((requirement) => [
      requirement.label,
      { title: requirement.text },
    ]),
  );
  const opinions: IssueOpinion[] = issue.opinions.items.map((opinion) => ({
    id: opinion.opinionId,
    requestId: opinion.opinionRequestId,
    name: opinion.name,
    jobs: opinion.jobs,
    date: formatMonthDayTime(opinion.answeredAt),
    editedDate: opinion.editedAt ? formatMonthDayTime(opinion.editedAt) : null,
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

  // 오른쪽 결정 칸: 결정 전이면 할 일(결정 · 의견 작성), 결정 뒤면 결과. 할 일이 없으면 칸을 두지 않음
  const canDecideHere = isAdmin && isPending && issue.permissions.canDecide;
  const writesOpinion =
    issue.permissions.canWriteOpinion &&
    !!issue.myRequest &&
    !issue.myRequest.answered &&
    isPending;
  const railItems = [
    decisionSummary,
    isAdmin &&
      isPending &&
      (canDecideHere ? (
        <DecisionForm
          key="decide"
          requirements={issue.requirements}
          isDeciding={decideIssue.isPending}
          onDecide={handleDecide}
        />
      ) : (
        <p key="decide" className="text-[13px] leading-normal text-fg-sub">
          요구사항이 걸린 이슈는 기획 직무 관리자가 결정해요.
        </p>
      )),
    writesOpinion && issue.myRequest && (
      <OpinionForm
        key="opinion"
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
    ),
    !isPending && !issue.decision && (
      <p key="closed" className="text-[13px] leading-normal text-fg-sub">
        {issue.closeReason
          ? CLOSE_REASON_MESSAGE[issue.closeReason]
          : `${STATUS[issue.status].label}된 이슈예요.`}
      </p>
    ),
  ].filter(Boolean);

  return (
    <RefKnownContext.Provider value={knownRefs}>
      <div className="flex flex-col gap-6">
        <PageTop gap={6}>
          <BackLink to="/issues">이슈 · 결정</BackLink>

          <div className="flex flex-col gap-1.5">
            {/* 번호 옆에 유형(상호 모순 등). AI가 찾은 이슈에만 있음 */}
            <div className="flex items-center gap-2 leading-normal">
              <span className="font-mono text-xs text-fg-muted">
                {issue.label}
              </span>
              {detectType && (
                <span className="text-xs font-medium text-fg-sub">
                  {DETECT_TYPE[detectType].label}
                </span>
              )}
            </div>
            <h1 className="text-[26px] leading-[1.35] font-semibold tracking-[-0.02em]">
              {issue.title}
            </h1>
            <IssueMetaLine
              issue={issue}
              isPending={isPending}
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
        </PageTop>

        <div className="flex items-start gap-10">
          <div className="flex max-w-[880px] min-w-0 flex-1 flex-col gap-10">
            <section className="flex flex-col gap-3">
              <h2 className={SECTION_HEAD}>쟁점</h2>
              {/* AI 이슈의 summary는 description(판정 이유)을 300자로 자른 것이라 전문 하나만 */}
              {(issue.description ?? issue.summary) && (
                <p className="text-[15px] leading-[1.6] whitespace-pre-wrap">
                  <RefText text={issue.description ?? issue.summary ?? ''} />
                </p>
              )}
              {issue.quote && (
                <div className="flex flex-col gap-1 border-l-2 border-fg pl-3 text-sm leading-normal">
                  <p>{issue.quote.text}</p>
                  {issue.quote.proposedText && (
                    <p className="text-primary">→ {issue.quote.proposedText}</p>
                  )}
                </div>
              )}
              <RequirementPair requirements={issue.requirements} />
            </section>

            {options && (
              <AiJudgeSection
                status={options.status}
                perspectives={options.perspectives}
                myJobs={team.jobs}
                options={options.items}
                isRetrying={retryOptions.isPending}
                onRetry={() =>
                  options.jobId !== null &&
                  retryOptions.mutate(options.jobId, { onError: showApiError })
                }
              />
            )}

            <section className="flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <h2 className={SECTION_HEAD}>
                  의견 {issue.opinions.answered}/
                  {Math.max(issue.opinions.requested, issue.opinions.answered)}
                </h2>
                {issue.permissions.canRequestOpinion && isPending && (
                  <Button
                    variant="outline"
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
                          isNested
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
          </div>

          {/* 고정된 윗부분 바로 아래(+24px)에 붙어 따라옴 */}
          {railItems.length > 0 && (
            <aside
              aria-label={isPending ? '결정' : '결정 결과'}
              className="sticky top-[calc(var(--page-sticky-top)+var(--page-top-height,0px)+1.5rem)] flex w-[340px] shrink-0 flex-col gap-6 border-l border-line pl-8 [&>*+*]:border-t [&>*+*]:border-line [&>*+*]:pt-6"
            >
              {railItems}
            </aside>
          )}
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
    </RefKnownContext.Provider>
  );
};

export default IssueDetailPage;
