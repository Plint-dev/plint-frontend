import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import DecisionForm from '@/components/issue/DecisionForm';
import AiJudgeSection from '@/components/issue/AiJudgeSection';
import IssueInfoPanel from '@/components/issue/IssueInfoPanel';
import {
  DECISION_LABEL,
  DETECT_TYPE,
  ISSUE_TYPE_LABEL,
  SEVERITY,
  STATUS,
  formatDate,
  isPendingStatus,
} from '@/components/issue/issueLabels';
import OpinionForm from '@/components/issue/OpinionForm';
import OpinionList from '@/components/issue/OpinionList';
import OpinionRequestModal from '@/components/issue/OpinionRequestModal';
import useIssueAiJudge from '@/components/issue/useIssueAiJudge';
import Button from '@/components/ui/Button';
import StatusDot from '@/components/ui/StatusDot';
import useToast from '@/components/ui/useToast';
import { canDecideIssue } from '@/lib/permission';
import { MOCK_ME, MOCK_TODAY, getMockIssueDetail } from '@/mocks/issue';
import { MOCK_LAYOUT } from '@/mocks/layout';

import type { DecisionDraft } from '@/components/issue/DecisionForm';
import type { OpinionRequestDraft } from '@/components/issue/OpinionRequestModal';
import type { IssueDetail } from '@/mocks/issue';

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
  // TODO: authStore 연결 후 로그인 사용자 값으로 교체
  const { jobs, isAdmin } = MOCK_LAYOUT;

  // TODO: 이슈 상세 API(ISS-03) · AI 참고 선택지 API(ISS-05) 연결
  const [issue, setIssue] = useState<IssueDetail | undefined>(() =>
    getMockIssueDetail(issueId),
  );
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  const [requestKey, setRequestKey] = useState(0);
  // 관리자가 아닌 멤버가 이번에 의견을 보낸 날
  const [answeredAt, setAnsweredAt] = useState<string | null>(null);
  const aiJudge = useIssueAiJudge(issueId);

  if (!issue) {
    return (
      <div className="flex flex-col items-start gap-3 py-16 leading-normal">
        <p className="text-sm font-semibold">이슈를 찾을 수 없어요</p>
        <Link to="/issues" className="text-[13px] font-medium text-primary">
          이슈·결정 목록으로
        </Link>
      </div>
    );
  }

  const isPending = isPendingStatus(issue.status);
  const canDecide = canDecideIssue(
    { jobs, isAdmin },
    { hasRequirement: issue.requirements.length > 0 },
  );
  const answeredNames = issue.opinions.map((opinion) => opinion.name);
  const today = formatDate(MOCK_TODAY);

  const handleRequest = ({ members, deadline }: OpinionRequestDraft) => {
    setIssue({
      ...issue,
      status: 'REQUESTING',
      requestedOpinionCount: issue.requestedOpinionCount + members.length,
    });
    setIsRequestOpen(false);
    const names = members.map((member) => member.name).join(', ');
    showToast({
      message: `${names} 님에게 의견을 요청했어요 (${deadline}까지)`,
    });
  };

  const handleOpinionSubmit = (body: string) => {
    setIssue({
      ...issue,
      // 내 의견은 목록 맨 위
      opinions: [
        {
          id: Date.now(),
          name: MOCK_ME.name,
          jobs: MOCK_ME.jobs,
          date: today,
          body,
          isMine: true,
        },
        ...issue.opinions,
      ],
    });
    setAnsweredAt(today);
    showToast({ message: '의견을 보냈어요' });
  };

  const handleOpinionEdit = (id: number, body: string) => {
    setIssue({
      ...issue,
      opinions: issue.opinions.map((opinion) =>
        opinion.id === id ? { ...opinion, body } : opinion,
      ),
    });
    showToast({ message: '의견을 고쳤어요' });
  };

  const handleDecide = ({ result, change }: DecisionDraft) => {
    showToast({
      message: change
        ? `${issue.label} 이슈를 ${DECISION_LABEL[result]}했어요. ${change.label} 문장을 원문에 반영했어요.`
        : `${issue.label} 이슈를 ${DECISION_LABEL[result]}했어요`,
    });
    navigate('/issues');
  };

  const myAnswerRow = issue.myRequest && {
    label: '내 답변',
    value: answeredAt ? (
      `보냄 · ${answeredAt}`
    ) : (
      <span className="text-conflict">
        아직 · {issue.myRequest.deadline}까지
      </span>
    ),
  };

  return (
    <div className="flex flex-col gap-6">
      <Link
        to="/issues"
        className="w-fit text-sm leading-normal text-fg-sub hover:text-fg"
      >
        ← 이슈·결정 · {issue.label}
      </Link>

      <div className="flex flex-col gap-4">
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          {issue.title}
        </h1>
        <div className="flex flex-wrap items-center gap-2.5">
          {issue.detectType && (
            <StatusDot
              color={DETECT_TYPE[issue.detectType].color}
              label={DETECT_TYPE[issue.detectType].label}
            />
          )}
          <StatusDot
            color={SEVERITY[issue.severity].color}
            label={SEVERITY[issue.severity].label}
          />
          <StatusDot color="gray" label={ISSUE_TYPE_LABEL[issue.issueType]} />
          {isPending && issue.dDay !== undefined && issue.dDay <= 0 && (
            <span className="rounded bg-conflict px-2 py-0.5 text-xs leading-normal font-medium text-white">
              {issue.dDay === 0 ? '오늘 마감' : '기한 지남'}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-start gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-10">
          <section className="flex flex-col gap-3">
            <h2 className={SECTION_TITLE}>쟁점</h2>
            <p className="text-sm leading-normal">{issue.summary}</p>
            {issue.requirements.map((requirement) => (
              <p
                key={requirement.label}
                className="rounded-lg bg-fill px-3 py-2 text-[13px] leading-normal"
              >
                {requirement.label} {requirement.text}
              </p>
            ))}
          </section>

          <AiJudgeSection
            status={aiJudge.status}
            perspectives={aiJudge.perspectives}
            options={issue.options}
            onRetry={aiJudge.retry}
          />

          <section className="flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h2 className={SECTION_TITLE}>
                의견 {issue.opinions.length}/
                {Math.max(issue.requestedOpinionCount, issue.opinions.length)}
              </h2>
              {isAdmin && isPending && (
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
            <OpinionList
              opinions={issue.opinions}
              canEdit={isPending}
              onEdit={handleOpinionEdit}
            />
          </section>

          {/* 의견 요청을 받은 멤버만, 보내기 전까지 */}
          {!isAdmin && issue.myRequest && !answeredAt && isPending && (
            <OpinionForm
              request={issue.myRequest}
              onSubmit={handleOpinionSubmit}
            />
          )}

          {isAdmin &&
            isPending &&
            (canDecide ? (
              <DecisionForm
                requirements={issue.requirements}
                onDecide={handleDecide}
              />
            ) : (
              <p className="rounded-xl bg-subtle px-4 py-3.5 text-[13px] leading-normal text-fg-sub">
                요구사항이 걸린 이슈는 기획 직무 관리자가 결정해요.
              </p>
            ))}

          {!isPending && (
            <p className="rounded-xl bg-subtle px-4 py-3.5 text-[13px] leading-normal text-fg-sub">
              {STATUS[issue.status].label}된 이슈예요.
            </p>
          )}
        </div>

        <div className="sticky top-20 w-[300px] shrink-0">
          <IssueInfoPanel
            issue={issue}
            opinionRow={
              isAdmin
                ? {
                    label: '요청한 의견',
                    value: `${issue.opinions.length}/${issue.requestedOpinionCount} 답함`,
                  }
                : myAnswerRow
            }
          />
        </div>
      </div>

      <OpinionRequestModal
        // 열 때마다 입력을 새로 시작 (창은 닫기만 하고 지우지 않아야 토스트 위치가 따라감)
        key={requestKey}
        isOpen={isRequestOpen}
        issueTitle={issue.title}
        issueDDay={issue.dDay}
        answeredNames={answeredNames}
        onClose={() => setIsRequestOpen(false)}
        onSubmit={handleRequest}
      />
    </div>
  );
};

export default IssueDetailPage;
