import { Link, useNavigate } from 'react-router';

import {
  ISSUE_TYPE_LABEL,
  SEVERITY,
  STATUS,
  memberOptionLabel,
} from '@/components/issue/issueLabels';
import Button from '@/components/ui/Button';
import StatusDot from '@/components/ui/StatusDot';
import PageTop from '@/components/layout/PageTop';
import { getGreetingName, useMember } from '@/features/auth/member';
import { useVersions } from '@/features/document/hooks';
import { useIssues } from '@/features/issue/hooks';
import { useRequirements } from '@/features/requirement/hooks';
import { useCurrentProject, useTeamMembers } from '@/features/team/hooks';
import { JOB, JOB_LABEL } from '@/types/code';

import type { IssueListItem } from '@/features/issue/types';
import type { TeamMember } from '@/features/team/types';
import type { Job } from '@/types/code';
import type { ReactNode } from 'react';

const LINK_CLASS =
  'self-start text-[13px] leading-normal font-medium text-primary hover:underline';
const EMPTY_CLASS = 'text-[13px] leading-normal text-fg-sub';
// 카드마다 보여 줄 이슈 수
const LIST_SIZE = 3;

const Card = ({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-3 rounded-xl bg-subtle px-5 pt-5 pb-5">
    <div className="flex items-start justify-between gap-4">
      <h2 className="text-[15px] leading-normal font-semibold">{title}</h2>
      {action}
    </div>
    {children}
  </section>
);

// 팀 구성: "5명 · 기획 1, 개발 2, 디자인 1, QA 1" (프론트 · 백엔드는 개발로 묶고, 직무가 여럿이면 각각 셈)
const teamSummary = (members: TeamMember[]) => {
  const groups: Array<[string, readonly Job[]]> = [
    [JOB_LABEL.PLANNER, [JOB.PLANNER]],
    ['개발', [JOB.FRONTEND, JOB.BACKEND]],
    [JOB_LABEL.DESIGN, [JOB.DESIGN]],
    [JOB_LABEL.QA, [JOB.QA]],
  ];
  const counts = groups
    .map(
      ([label, jobs]) =>
        [
          label,
          members.filter((member) =>
            member.jobs.some((job) => jobs.includes(job)),
          ).length,
        ] as const,
    )
    .filter(([, count]) => count > 0)
    .map(([label, count]) => `${label} ${count}`);
  return [`${members.length}명`, counts.join(', ')].filter(Boolean).join(' · ');
};

const IssueRow = ({
  issue,
  aside,
}: {
  issue: IssueListItem;
  aside: ReactNode;
}) => (
  <li className="flex items-start justify-between gap-3 border-b border-line py-3 first:pt-0 last:border-b-0">
    <div className="flex min-w-0 flex-col gap-1">
      <Link
        to={`/issues/${issue.issueId}`}
        className="flex min-w-0 gap-2 text-sm leading-normal font-medium hover:underline"
      >
        <span className="shrink-0 text-primary">{issue.label}</span>
        <span className="truncate">{issue.title}</span>
      </Link>
      <p className="text-xs leading-normal text-fg-sub">
        {ISSUE_TYPE_LABEL[issue.issueType]}
      </p>
    </div>
    {aside}
  </li>
);

// 19a 합류 · 첫 화면. 초대로 합류한 뒤 처음 한 번만 보이고 이후엔 홈
// 지금 팀 · 프로젝트의 실제 값을 기존 API로 모아 보여 줌 (기획서 DOC-07 · 요구사항 REQ-01 · 이슈 ISS-01 · 멤버 TEAM-03)
const WelcomePage = () => {
  const navigate = useNavigate();
  const { me, team } = useMember();
  const { project } = useCurrentProject();
  const projectId = project?.projectId;
  // 홈과 같은 인사말 이름
  const firstName = getGreetingName(me.name);

  const versionsQuery = useVersions(projectId);
  const latest = versionsQuery.data?.find((version) => version.latest);
  const requirementsQuery = useRequirements(projectId, {
    sort: 'docOrder',
    page: 1,
    size: 1,
  });
  // 탭별 개수만 씀 (전체 · 결정 대기)
  const issueCountQuery = useIssues(projectId, {
    tab: 'ALL',
    page: 1,
    size: 1,
  });
  const decidedQuery = useIssues(projectId, {
    tab: 'ALL',
    status: ['APPROVED', 'APPLIED', 'REJECTED'],
    page: 1,
    size: LIST_SIZE,
  });
  const myIssuesQuery = useIssues(projectId, {
    tab: 'PENDING',
    assignee: ['me'],
    page: 1,
    size: LIST_SIZE,
  });
  const members = useTeamMembers(team.teamId).data ?? [];
  const owner = members.find((member) => member.role === 'OWNER');

  const tabs = issueCountQuery.data?.tabs;
  const decided = decidedQuery.data?.items ?? [];
  const myIssues = myIssuesQuery.data?.items ?? [];
  const myIssueCount = myIssuesQuery.data?.totalElements ?? 0;

  return (
    <div className="flex flex-col gap-6">
      <PageTop>
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          {team.teamName}에 합류했어요, {firstName} 님
        </h1>
      </PageTop>

      <Card
        title={project ? `프로젝트 요약 · ${project.name}` : '프로젝트 요약'}
        action={
          <Button
            size="lg"
            disabled={!latest}
            onClick={() => navigate('/documents/review')}
          >
            기획서 읽기
          </Button>
        }
      >
        <dl className="grid grid-cols-[100px_1fr] gap-y-1.5 text-[13px] leading-normal">
          <dt className="text-fg-sub">기획서</dt>
          <dd>
            {latest
              ? `${latest.version} (최신) · 요구사항 ${requirementsQuery.data?.totalElements ?? 0}개`
              : '등록된 기획서 없음'}
          </dd>
          <dt className="text-fg-sub">이슈</dt>
          <dd>
            {tabs
              ? `${tabs.ALL}개 중 ${tabs.ALL - tabs.PENDING}개 해결 · 미해결 ${tabs.PENDING}개`
              : '-'}
          </dd>
          <dt className="text-fg-sub">관리자</dt>
          <dd>{owner ? memberOptionLabel(owner) : '-'}</dd>
          <dt className="text-fg-sub">팀</dt>
          <dd>{members.length > 0 ? teamSummary(members) : '-'}</dd>
        </dl>
      </Card>

      <div className="grid grid-cols-2 items-start gap-4">
        <Card title="최근 결정">
          {decided.length === 0 ? (
            <p className={EMPTY_CLASS}>아직 결정한 이슈가 없어요</p>
          ) : (
            <ul className="flex flex-col">
              {decided.map((issue) => (
                <IssueRow
                  key={issue.issueId}
                  issue={issue}
                  aside={
                    <StatusDot
                      color={STATUS[issue.status].color}
                      label={STATUS[issue.status].label}
                    />
                  }
                />
              ))}
            </ul>
          )}
          <Link to="/issues" className={LINK_CLASS}>
            결정 이력 전체 보기
          </Link>
        </Card>

        <Card
          title={
            myIssueCount > 0
              ? `내가 맡은 이슈 · ${myIssueCount}개`
              : '내가 맡은 이슈'
          }
        >
          {myIssues.length === 0 ? (
            <p className={EMPTY_CLASS}>
              지금 내가 맡은 결정 대기 이슈가 없어요
            </p>
          ) : (
            <ul className="flex flex-col">
              {myIssues.map((issue) => (
                <IssueRow
                  key={issue.issueId}
                  issue={issue}
                  aside={
                    issue.severity && (
                      <StatusDot
                        color={SEVERITY[issue.severity].color}
                        label={`심각도 ${SEVERITY[issue.severity].label}`}
                      />
                    )
                  }
                />
              ))}
            </ul>
          )}
          <Link to="/issues" className={LINK_CLASS}>
            이슈 · 결정에서 보기
          </Link>
        </Card>
      </div>
    </div>
  );
};

export default WelcomePage;
