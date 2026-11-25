import { Link, useNavigate } from 'react-router';

import DecisionList from '@/components/home/DecisionList';
import HomeHeading from '@/components/home/HomeHeading';
import HomeSection from '@/components/home/HomeSection';
import SetupPanel from '@/components/home/SetupPanel';
import { teamSettingPath } from '@/components/layout/menu';
import Button from '@/components/ui/Button';

import type { SetupStep } from '@/components/home/SetupPanel';
import type { ReactNode } from 'react';
import type {
  HomeHeadlineKind,
  HomeResponse,
  OnboardingStep,
  ProjectSummary,
} from '@/features/team/types';

interface AdminHomeProps {
  firstName: string;
  // 시작하기 · 팀원 모집은 대표 관리자만 (사이드바 메뉴와 같은 기준)
  isOwner: boolean;
  teamName: string;
  // 프로젝트가 없으면 null (홈 API도 부르지 않음)
  project: ProjectSummary | null;
  home: HomeResponse | null;
  // 프로젝트가 없을 때 팀 이름을 정했는지 (서버와 같은 기준: 기본 이름 "이름의 팀"에서 바꿈)
  isTeamNamed: boolean;
  // 제목 바로 아래 안내 (보이는 프로젝트 없이 숨긴 프로젝트만 있을 때)
  notice?: ReactNode;
}

const getHeadline = (
  firstName: string,
  { kind, count }: { kind: HomeHeadlineKind; count: number },
) => {
  if (kind === 'DEADLINE_TODAY')
    return `${firstName} 님, 오늘 마감인 결정이 ${count}개 있어요`;
  if (kind === 'NEW_OPINIONS')
    return `${firstName} 님, 새 의견이 ${count}개 왔어요`;
  if (kind === 'UNDECIDED')
    return `${firstName} 님, 결정할 이슈가 ${count}개 있어요`;
  return `${firstName} 님, 지금 결정할 이슈가 없어요`;
};

// 02a 시작하기 (기획서 없음) · 02b 시작하기 1/3 · 02c 관리자 홈
const AdminHome = ({
  firstName,
  isOwner,
  teamName,
  project,
  home,
  isTeamNamed,
  notice,
}: AdminHomeProps) => {
  const navigate = useNavigate();
  const decisions = home?.issuesToDecide ?? [];
  const hasDocument = Boolean(project?.latestVersion);
  const isStepDone = (step: OnboardingStep) =>
    home ? home.onboarding.done.includes(step) : false;

  const steps: SetupStep[] = [
    project && hasDocument
      ? {
          key: 'document',
          title: '기획서 올리기',
          description: `${project.name} ${project.latestVersion} · 분석 끝`,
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
    isStepDone('INVITE')
      ? {
          key: 'invite',
          title: '팀원 초대하기',
          description: '팀원을 초대했어요',
          isDone: true,
          actionLabel: '멤버 · 역할 보기',
          onAction: () => navigate(teamSettingPath('MEMBER')),
        }
      : {
          key: 'invite',
          title: '팀원 초대하기',
          description: '초대 링크를 보내면 바로 합류해요',
          isDone: false,
          actionLabel: '팀원 초대하기',
          onAction: () => navigate(teamSettingPath('MEMBER')),
        },
    (home ? isStepDone('TEAM_NAME') : isTeamNamed)
      ? {
          key: 'teamName',
          title: '팀 이름 정하기',
          description: `${teamName} 팀이에요.`,
          isDone: true,
          actionLabel: '팀 규칙 보기',
          onAction: () => navigate(teamSettingPath('RULE')),
        }
      : {
          key: 'teamName',
          title: '팀 이름 정하기',
          description: `지금은 "${teamName}"이에요`,
          isDone: false,
          actionLabel: '이름 바꾸기',
          onAction: () => navigate('/settings'),
        },
  ];
  const remainingStepCount = steps.filter((step) => !step.isDone).length;

  // 02a 기획서 없음 (시작하기는 대표 관리자만)
  if (!hasDocument || !home) {
    return (
      <div className="flex flex-col gap-6">
        <HomeHeading
          title={`${firstName} 님, 아직 기획서가 없어요`}
          description={
            isOwner
              ? '아래 순서로 시작해 보세요.'
              : '기획서가 올라오면 결정할 이슈를 여기서 볼 수 있어요.'
          }
        />
        {notice}
        {isOwner && <SetupPanel steps={steps} />}
      </div>
    );
  }

  // 02b 시작하기가 남아 있음
  if (isOwner && home.onboarding.show && remainingStepCount > 0) {
    return (
      <div className="flex flex-col gap-6">
        <HomeHeading
          title={getHeadline(firstName, home.headline)}
          description={`남은 시작하기 ${remainingStepCount}개도 해 보세요.`}
        />
        <SetupPanel steps={steps} />
        <HomeSection title="결정해 주세요">
          <DecisionList
            decisions={decisions}
            variant="setup"
            emptyMessage="발견된 이슈가 없습니다."
          />
          {decisions.length > 0 && (
            <Link
              to="/issues"
              className="self-start text-[13px] font-medium text-primary"
            >
              이슈 모두 보기
            </Link>
          )}
        </HomeSection>
      </div>
    );
  }

  // 02c 관리자 홈
  const { versionCheck, recruiting } = home;
  const recruitSummaries = recruiting && [
    { label: '모집 중인 공고', value: recruiting.openPosts },
    { label: '새 지원자', value: recruiting.newApplicants },
    { label: '오늘 면접', value: recruiting.interviewsToday },
  ];

  return (
    <div className="flex flex-col gap-5">
      <HomeHeading title={getHeadline(firstName, home.headline)} />

      {versionCheck && versionCheck.remaining > 0 && (
        <div className="flex items-center gap-3 rounded-xl bg-warning-soft px-5 py-3.5">
          <div className="flex min-w-0 flex-1 flex-col gap-0.5">
            <p className="text-sm font-semibold text-warning">
              새 버전 {versionCheck.to} 확인 {versionCheck.remaining}개 남음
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
          decisions={decisions}
          variant="dashboard"
          emptyMessage="지금 결정할 이슈가 없습니다."
        />
        {decisions.length > 0 && (
          <Link
            to="/issues"
            className="self-start text-[13px] font-medium text-primary"
          >
            이슈 모두 보기
          </Link>
        )}
      </HomeSection>

      {isOwner && recruitSummaries && (
        <HomeSection title="팀원 모집">
          <div className="flex items-center rounded-xl bg-subtle py-4">
            <dl className="flex flex-1 items-center">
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
