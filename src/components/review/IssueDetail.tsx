import { useNavigate } from 'react-router';

import NumberBadge from '@/components/ui/NumberBadge';
import IssueTypeIcon from '@/components/review/IssueTypeIcon';
import { CONFLICT_TYPE_LABEL } from '@/components/review/reviewLabels';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import { REVIEW_FIELD_LABEL } from '@/mocks/review';

import type { ReviewIssue } from '@/mocks/review';

interface IssueDetailProps {
  issue: ReviewIssue;
  position: { index: number; total: number };
  // 관리자: 의견 · 결정하기 (04c) / 그 외: 관점별 입장 · 선택지 · 의견 작성 (04i)
  isAdminView: boolean;
  canDecide: boolean;
  isReadOnly: boolean;
  onBack: () => void;
  onQuoteSelect: (sentenceId: string) => void;
}

const SECTION_TITLE = 'text-[15px] leading-normal font-semibold';

// 04c · 04i 문제 상세
const IssueDetail = ({
  issue,
  position,
  isAdminView,
  canDecide,
  isReadOnly,
  onBack,
  onQuoteSelect,
}: IssueDetailProps) => {
  const navigate = useNavigate();
  const { opinionRequest } = issue;

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-center leading-normal">
        <button
          type="button"
          onClick={onBack}
          className="flex-1 cursor-pointer text-left text-[13px] font-medium text-primary"
        >
          ← 목록
        </button>
        {position.index > 0 && (
          <p className="text-xs text-fg-sub">
            {position.index} / {position.total}
          </p>
        )}
      </div>

      <div className="flex items-center gap-2">
        <IssueTypeIcon type={issue.type} />
        <p className="text-[13px] leading-normal text-fg-sub">
          {CONFLICT_TYPE_LABEL[issue.type]}
          {issue.isSevere && (
            <>
              {' · '}
              <span className="text-danger">심각도 높음</span>
            </>
          )}
          {' · '}
          {issue.fields.map((field) => REVIEW_FIELD_LABEL[field]).join(', ')}
        </p>
      </div>

      <h2 className={SECTION_TITLE}>{issue.summary}</h2>

      {issue.requirements.map((requirement) => (
        <button
          key={requirement.label}
          type="button"
          disabled={!requirement.sentenceId}
          onClick={() =>
            requirement.sentenceId && onQuoteSelect(requirement.sentenceId)
          }
          className="w-full cursor-pointer rounded-lg bg-fill px-3 py-2 text-left text-[13px] leading-normal disabled:cursor-default"
        >
          <NumberBadge no={issue.no} className="mr-1" /> {requirement.label}{' '}
          {requirement.text}
        </button>
      ))}

      <hr className="border-line" />

      {isAdminView ? (
        <>
          {opinionRequest && (
            <section className="flex flex-col gap-3.5">
              <h3 className={SECTION_TITLE}>
                의견 {opinionRequest.opinions.length}/
                {opinionRequest.requestedCount}
              </h3>
              {opinionRequest.opinions.map((opinion) => (
                <div key={opinion.name} className="flex gap-2.5">
                  <Avatar name={opinion.name} />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5 leading-normal">
                    <p className="text-xs text-fg-muted">
                      <span className="font-medium text-fg">
                        {opinion.name}
                      </span>
                      {`  ${opinion.job} · ${opinion.date}`}
                    </p>
                    {/* 세 줄 넘는 의견은 줄여서 보여주고 전체는 이슈 상세에서 */}
                    <p className="line-clamp-3 text-[13px]">{opinion.text}</p>
                  </div>
                </div>
              ))}
            </section>
          )}
          {issue.deadline && (
            <p
              className={
                issue.deadline.isToday
                  ? 'text-[13px] leading-normal font-medium text-conflict'
                  : 'text-[13px] leading-normal text-fg-sub'
              }
            >
              {issue.deadline.text}
              {issue.blockedTaskCount > 0 &&
                ` · 막힌 태스크 ${issue.blockedTaskCount}개`}
            </p>
          )}
          {canDecide && !isReadOnly && !issue.isResolved && (
            <Button
              size="lg"
              className="w-full"
              onClick={() => navigate(`/issues/${issue.issueId}`)}
            >
              결정하기
            </Button>
          )}
        </>
      ) : (
        <>
          {issue.perspectives.length > 0 && (
            <section className="flex flex-col gap-2.5">
              <h3 className={SECTION_TITLE}>관점별 입장</h3>
              <ul className="flex flex-col overflow-hidden rounded-[10px] bg-subtle">
                {issue.perspectives.map((perspective) => (
                  <li
                    key={perspective.name}
                    className="flex flex-col gap-1 border-line px-3.5 py-3 leading-normal [&:not(:last-child)]:border-b"
                  >
                    <div className="flex items-center gap-2">
                      <p className="text-[13px] font-semibold">
                        {perspective.name}
                      </p>
                      <span className="rounded bg-conflict-soft px-1.5 py-px text-[11px] font-medium text-conflict">
                        위험 · {perspective.risk}
                      </span>
                    </div>
                    <p className="text-[13px] text-fg-sub">
                      {perspective.text}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          )}
          {issue.options.length > 0 && (
            <section className="flex flex-col gap-2.5">
              <h3 className={SECTION_TITLE}>선택지</h3>
              {issue.options.map((option) => (
                <div
                  key={option.key}
                  className="flex gap-2.5 rounded-[10px] border border-line p-3 leading-normal"
                >
                  <span className="flex size-[22px] shrink-0 items-center justify-center rounded-md bg-dark text-xs font-semibold text-white">
                    {option.key}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-1.5">
                    <p className="text-[13px] font-semibold">{option.title}</p>
                    <div className="flex flex-col gap-0.5 text-xs">
                      <p className="text-success">+ {option.pros}</p>
                      <p className="text-fg-sub">− {option.cons}</p>
                    </div>
                  </div>
                </div>
              ))}
            </section>
          )}
          {/* 의견 요청을 받은 이슈에만 버튼이 있음 */}
          {opinionRequest?.isRequestedToMe &&
            !isReadOnly &&
            !issue.isResolved && (
              <Button
                size="lg"
                className="w-full"
                onClick={() => navigate(`/issues/${issue.issueId}`)}
              >
                의견 작성
              </Button>
            )}
        </>
      )}
    </div>
  );
};

export default IssueDetail;
