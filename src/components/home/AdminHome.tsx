import { Link, useNavigate } from 'react-router';

import DecisionList from '@/components/home/DecisionList';
import HomeHeading from '@/components/home/HomeHeading';
import HomeSection from '@/components/home/HomeSection';
import SetupPanel from '@/components/home/SetupPanel';
import Button from '@/components/ui/Button';
import useToast from '@/components/ui/useToast';
import { cn } from '@/lib/cn';
import { MOCK_HOME_ADMIN, MOCK_HOME_SETUP } from '@/mocks/home';

import type { SetupStep } from '@/components/home/SetupPanel';

// 결정해 주세요는 마감이 급한 순으로 최대 3개
const MAX_DECISIONS = 3;

interface AdminHomeProps {
  firstName: string;
  // 팀원 모집은 대표 관리자만 (사이드바 메뉴와 같은 기준)
  isOwner: boolean;
}

const getDashboardHeadline = (
  firstName: string,
  todayDueCount: number,
  newOpinionCount: number,
  undecidedCount: number,
) => {
  if (todayDueCount > 0)
    return `${firstName} 님, 오늘 마감인 결정이 ${todayDueCount}개 있어요`;
  if (newOpinionCount > 0)
    return `${firstName} 님, 새 의견이 ${newOpinionCount}개 왔어요`;
  if (undecidedCount > 0)
    return `${firstName} 님, 결정할 이슈가 ${undecidedCount}개 있어요`;
  return `${firstName} 님, 지금 결정할 이슈가 없어요`;
};

const ProgressRow = ({
  label,
  summary,
  done,
  total,
}: {
  label: string;
  summary: string;
  done: number;
  total: number;
}) => {
  const percent = total === 0 ? 0 : Math.round((done / total) * 100);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex text-[13px] leading-normal">
        <p className="flex-1 font-medium">{label}</p>
        <p className="text-fg-sub">{summary}</p>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 w-full max-w-[500px] overflow-hidden rounded-[3px] bg-track"
      >
        <div
          className="h-full rounded-[3px] bg-primary"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
};

// 02a 시작하기 (기획서 없음) · 02b 시작하기 1/3 · 02c 관리자 홈
const AdminHome = ({ firstName, isOwner }: AdminHomeProps) => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const setup = MOCK_HOME_SETUP;
  const {
    decisions,
    blockedTaskCount,
    newOpinionCount,
    newVersion,
    progress,
    recruit,
  } = MOCK_HOME_ADMIN;

  const sortedDecisions = [...decisions].sort(
    (a, b) => a.dueInDays - b.dueInDays,
  );
  const topDecisions = sortedDecisions.slice(0, MAX_DECISIONS);

  // TODO: 초대 링크 생성 API 연결
  const handleCopyInviteLink = async () => {
    try {
      await navigator.clipboard.writeText(setup.inviteLink);
      showToast({ message: '초대 링크를 복사했어요.' });
    } catch {
      showToast({
        type: 'error',
        message: '초대 링크를 복사하지 못했습니다. 다시 시도해주세요.',
      });
    }
  };

  const steps: SetupStep[] = [
    setup.document
      ? {
          key: 'document',
          title: '기획서 올리기',
          description: `${setup.document.name} v${setup.document.version} · ${setup.document.uploadedAt} 올림 · 분석 끝`,
          isDone: true,
          actionLabel: '원문 검토 보기',
          onAction: () => navigate('/documents/review'),
        }
      : {
          key: 'document',
          title: '기획서 올리기',
          description: '올리면 AI가 서로 맞지 않는 문장을 찾아 드려요',
          isDone: false,
          actionLabel: '기획서 올리기',
          onAction: () => navigate('/documents/upload'),
        },
    setup.invitedCount > 0
      ? {
          key: 'invite',
          title: '팀원 초대하기',
          description: `팀원 ${setup.invitedCount}명 초대 · 합류 완료`,
          isDone: true,
          actionLabel: '멤버 · 역할 보기',
          onAction: () => navigate('/members'),
        }
      : {
          key: 'invite',
          title: '팀원 초대하기',
          description: '초대 링크를 보내면 바로 합류해요',
          isDone: false,
          actionLabel: '초대 링크 복사',
          onAction: handleCopyInviteLink,
        },
    setup.isTeamNamed
      ? {
          key: 'teamName',
          title: '팀 이름 정하기',
          description: `${setup.teamName} 팀이에요.`,
          isDone: true,
          actionLabel: '팀 규칙 보기',
          onAction: () => navigate('/team-rules'),
        }
      : {
          key: 'teamName',
          title: '팀 이름 정하기',
          description: `지금은 "${setup.teamName}"이에요`,
          isDone: false,
          actionLabel: '이름 바꾸기',
          onAction: () => navigate('/settings'),
        },
  ];
  const remainingStepCount = steps.filter((step) => !step.isDone).length;

  // 02a 기획서 없음
  if (!setup.document) {
    return (
      <div className="flex flex-col gap-6">
        <HomeHeading
          title={`${firstName} 님, 아직 기획서가 없어요`}
          description="아래 순서로 시작해 보세요."
        />
        <SetupPanel steps={steps} />
      </div>
    );
  }

  // 02b 시작하기가 남아 있음
  if (remainingStepCount > 0) {
    return (
      <div className="flex flex-col gap-6">
        <HomeHeading
          title={
            decisions.length > 0
              ? `${firstName} 님, 결정할 이슈가 ${decisions.length}개 있어요`
              : `${firstName} 님, 결정할 이슈가 없어요`
          }
          description={`기획서에서 문제 ${decisions.length}개를 찾았어요. 남은 시작하기 ${remainingStepCount}개도 해 보세요.`}
        />
        <SetupPanel steps={steps} />
        <HomeSection title="결정해 주세요">
          <DecisionList
            decisions={topDecisions}
            variant="setup"
            emptyMessage="발견된 이슈가 없습니다."
          />
          {decisions.length > 0 && (
            <Link
              to="/issues"
              className="self-start text-[13px] font-medium text-primary"
            >
              이슈 {decisions.length}개 모두 보기
            </Link>
          )}
        </HomeSection>
      </div>
    );
  }

  // 02c 관리자 홈
  const todayDueCount = decisions.filter((d) => d.dueInDays <= 0).length;
  const summaries = [
    { label: '미결정 이슈', value: decisions.length, isAlert: true },
    { label: '막힌 태스크', value: blockedTaskCount, isAlert: false },
    { label: '새 의견', value: newOpinionCount, isAlert: false },
  ];
  const { nextInterview } = recruit;
  const recruitSummaries = [
    { label: '모집 중인 공고', value: recruit.openPostingCount },
    { label: '새 지원자', value: recruit.newApplicantCount },
    { label: '오늘 면접', value: recruit.todayInterviewCount },
  ];

  return (
    <div className="flex flex-col gap-5">
      <HomeHeading
        title={getDashboardHeadline(
          firstName,
          todayDueCount,
          newOpinionCount,
          decisions.length,
        )}
      />

      <dl className="flex overflow-hidden rounded-xl bg-subtle">
        {summaries.map((summary) => (
          <div
            key={summary.label}
            className="flex flex-1 flex-col-reverse gap-0.5 px-5 py-4 leading-normal [&:not(:first-child)]:border-l [&:not(:first-child)]:border-line"
          >
            <dt className="text-[13px] text-fg-sub">{summary.label}</dt>
            <dd
              className={cn(
                'text-2xl font-semibold tracking-[-0.02em]',
                summary.isAlert && summary.value > 0 && 'text-conflict',
              )}
            >
              {summary.value}
            </dd>
          </div>
        ))}
      </dl>

      {newVersion && (
        <div className="flex items-center gap-3 rounded-xl bg-warning-soft px-5 py-3.5">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="text-sm font-semibold text-warning">
              새 버전 v{newVersion.version} 확인 {newVersion.remainingCount}개
              남음
            </p>
            <p className="text-[13px] text-fg-sub">
              확인을 마쳐야 확인할 문제 · 버전 비교 · 태스크 갱신이 만들어져요
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="h-auto px-3.5 py-[9px]"
            onClick={() => navigate('/documents/new-version')}
          >
            확인하기
          </Button>
        </div>
      )}

      <HomeSection title="결정해 주세요">
        <DecisionList
          decisions={topDecisions}
          variant="dashboard"
          emptyMessage="지금 결정할 이슈가 없습니다."
        />
      </HomeSection>

      <HomeSection title="팀 진행 상황">
        <div className="flex flex-col gap-5 rounded-xl bg-subtle p-5">
          <ProgressRow
            label="기획 확정 진행률"
            summary={`이슈 ${progress.totalIssueCount}개 중 ${progress.resolvedIssueCount}개 해결`}
            done={progress.resolvedIssueCount}
            total={progress.totalIssueCount}
          />
          <ProgressRow
            label="릴리스 태스크 완료율"
            summary={`${progress.totalTaskCount}개 중 ${progress.doneTaskCount}개 완료`}
            done={progress.doneTaskCount}
            total={progress.totalTaskCount}
          />
        </div>
      </HomeSection>

      {isOwner && (
        <HomeSection title="팀원 모집">
          <div className="flex items-center rounded-xl bg-subtle py-4">
            <dl className="flex items-center">
              {recruitSummaries.map((summary) => (
                <div
                  key={summary.label}
                  className="flex flex-col-reverse gap-0.5 px-5 leading-normal [&:not(:first-child)]:border-l [&:not(:first-child)]:border-line"
                >
                  <dt className="text-xs text-fg-sub">{summary.label}</dt>
                  <dd className="text-[22px] font-semibold tracking-[-0.02em]">
                    {summary.value}
                  </dd>
                </div>
              ))}
            </dl>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5 border-l border-line px-5 leading-normal">
              <p className="truncate text-sm font-medium">
                {nextInterview.time} {nextInterview.applicant} ·{' '}
                {nextInterview.job} 면접
              </p>
              <p className="truncate text-xs text-fg-sub">
                {nextInterview.method} · {nextInterview.attendees.join(', ')}{' '}
                참석
              </p>
            </div>
            <Button
              variant="outline"
              size="lg"
              className="mr-5 border-transparent"
              onClick={() => navigate('/recruit')}
            >
              지원자 보기
            </Button>
          </div>
        </HomeSection>
      )}
    </div>
  );
};

export default AdminHome;
