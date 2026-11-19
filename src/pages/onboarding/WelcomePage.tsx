import { Link, useNavigate } from 'react-router';

import Button from '@/components/ui/Button';
import PageTop from '@/components/layout/PageTop';
import { getGreetingName, useMember } from '@/features/auth/member';
import { cn } from '@/lib/cn';
import { MOCK_WELCOME } from '@/mocks/welcome';
import { FIELD_LABEL } from '@/types/code';

import type { WelcomeIssue } from '@/mocks/welcome';
import type { ReactNode } from 'react';

const SEVERITY: Record<
  WelcomeIssue['severity'],
  { label: string; dot: string; text: string }
> = {
  HIGH: { label: '심각도 높음', dot: 'bg-danger', text: 'text-danger' },
  MEDIUM: { label: '심각도 중간', dot: 'bg-warning', text: 'text-warning' },
  LOW: { label: '심각도 낮음', dot: 'bg-dot-gray', text: 'text-fg-sub' },
};

const LINK_CLASS =
  'self-start text-[13px] leading-normal font-medium text-primary hover:underline';

const Card = ({
  title,
  description,
  action,
  children,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
}) => (
  <section className="flex flex-col gap-3 rounded-xl bg-subtle px-5 pt-5 pb-5">
    <div className="flex items-start justify-between gap-4">
      <div className="flex flex-col gap-0.5">
        <h2 className="text-[15px] leading-normal font-semibold">{title}</h2>
        {description && (
          <p className="text-[13px] leading-normal text-fg-sub">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
    {children}
  </section>
);

// 19a 합류 · 첫 화면. 초대로 합류한 뒤 처음 한 번만 보이고 이후엔 홈
const WelcomePage = () => {
  const navigate = useNavigate();
  // TODO: 합류 첫 화면 API 연결. 처음 본 뒤에는 서버에 표시해서 다시 안 보이게
  const data = MOCK_WELCOME;
  const { project } = data;
  // 홈과 같은 인사말 이름
  const firstName = getGreetingName(useMember().me.name);
  const fieldNames = data.myFields
    .map((field) => FIELD_LABEL[field])
    .join(', ');

  return (
    <div className="flex flex-col gap-6">
      <PageTop>
        <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
          {data.teamName}에 합류했어요, {firstName} 님
        </h1>
      </PageTop>

      <Card
        title={`프로젝트 요약 · ${project.name}`}
        description={project.summary}
        action={
          <Button
            size="lg"
            disabled={!project.document}
            onClick={() => navigate('/documents/review')}
          >
            기획서 읽기
          </Button>
        }
      >
        <dl className="grid grid-cols-[100px_1fr] gap-y-1.5 text-[13px] leading-normal">
          <dt className="text-fg-sub">기획서</dt>
          <dd>
            {project.document
              ? `${project.document.version} (최신) · 요구사항 ${project.document.requirementCount}개`
              : '등록된 기획서 없음'}
          </dd>
          <dt className="text-fg-sub">이슈</dt>
          <dd>
            {project.issues.total}개 중 {project.issues.resolved}개 해결 ·
            미해결 {project.issues.total - project.issues.resolved}개
          </dd>
          <dt className="text-fg-sub">관리자</dt>
          <dd>{project.admin}</dd>
          <dt className="text-fg-sub">팀</dt>
          <dd>{project.team}</dd>
        </dl>
      </Card>

      <div className="grid grid-cols-2 items-start gap-4">
        <Card title="최근 결정">
          {data.recentDecisions.length === 0 ? (
            <p className="text-[13px] leading-normal text-fg-sub">
              아직 결정한 이슈가 없어요
            </p>
          ) : (
            <ul className="flex flex-col">
              {data.recentDecisions.map((decision) => (
                <li
                  key={decision.id}
                  className="flex flex-col gap-1 border-b border-line py-3 first:pt-0"
                >
                  <Link
                    to={`/issues/${decision.id}`}
                    className="flex gap-2 text-sm leading-normal font-medium hover:underline"
                  >
                    <span className="text-primary">{decision.label}</span>
                    {decision.title}
                  </Link>
                  <p className="text-xs leading-normal text-fg-sub">
                    {decision.decidedBy} · {decision.decidedAt} ·{' '}
                    {decision.reason}
                  </p>
                </li>
              ))}
            </ul>
          )}
          {/* TODO: 결정 이력만 모아 보는 화면이 생기면 그쪽으로 */}
          <Link to="/issues" className={LINK_CLASS}>
            결정 이력 전체 보기
          </Link>
        </Card>

        <Card
          title={
            data.myFields.length > 0
              ? `내 카테고리 이슈 · ${fieldNames} ${data.myIssues.length}개`
              : '내 카테고리 이슈'
          }
        >
          {data.myFields.length === 0 ? (
            <p className="text-[13px] leading-normal text-fg-sub">
              담당 카테고리가 아직 설정되지 않았어요
            </p>
          ) : data.myIssues.length === 0 ? (
            <p className="text-[13px] leading-normal text-fg-sub">
              지금 내 카테고리에 남은 이슈가 없어요
            </p>
          ) : (
            <ul className="flex flex-col">
              {data.myIssues.map((issue) => {
                const severity = SEVERITY[issue.severity];
                return (
                  <li
                    key={issue.id}
                    className="flex items-start justify-between gap-3 border-b border-line py-3 first:pt-0 last:border-b-0"
                  >
                    <div className="flex min-w-0 flex-col gap-1">
                      <Link
                        to={`/issues/${issue.id}`}
                        className="flex items-center gap-2 text-sm leading-normal font-medium hover:underline"
                      >
                        <span
                          aria-label={`${issue.sentenceNo}번 문장`}
                          className="flex size-4 shrink-0 items-center justify-center rounded-full border border-primary text-[10px] text-primary"
                        >
                          {issue.sentenceNo}
                        </span>
                        <span className="truncate">{issue.title}</span>
                      </Link>
                      <p className="text-xs leading-normal text-fg-sub">
                        {issue.meta}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'flex shrink-0 items-center gap-1.5 text-xs leading-normal font-medium',
                        severity.text,
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className={cn('size-1.5 rounded-full', severity.dot)}
                      />
                      {severity.label}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          <Link to="/issues" className={LINK_CLASS}>
            {data.myFields.length > 0 ? '이슈·결정에서 보기' : '전체 이슈 보기'}
          </Link>
        </Card>
      </div>
    </div>
  );
};

export default WelcomePage;
