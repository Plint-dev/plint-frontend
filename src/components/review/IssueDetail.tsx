import { useNavigate } from 'react-router';

import IssueTypeIcon from '@/components/review/IssueTypeIcon';
import { CONFLICT_TYPE_LABEL } from '@/components/review/reviewLabels';
import {
  PANEL_TOP_LINK_CLASS,
  PANEL_TOP_ROW_CLASS,
} from '@/components/review/ReviewSidePanel';
import Avatar from '@/components/ui/Avatar';
import Button from '@/components/ui/Button';
import NumberBadge from '@/components/ui/NumberBadge';
import { useIssue } from '@/features/issue/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { daysUntil, formatMonthDay } from '@/lib/date';
import { FIELD_LABEL, JOB_LABEL } from '@/types/code';

import type { IssueListItem } from '@/components/review/IssueList';

interface IssueDetailProps {
  issue: IssueListItem;
  // 지금 목록에서 몇째인지 (목록에 없으면 index 0)
  position: { index: number; total: number };
  isReadOnly: boolean;
  onBack: () => void;
  // 요구사항(R-번호)을 누르면 원문 그 문장으로
  onRequirementSelect: (label: string) => void;
}

const SECTION_TITLE = 'text-[15px] leading-normal font-semibold';

// 04c 원문 검토 · 문제 상세: 이슈 화면으로 넘어가기 전에 오른쪽 패널에서 쟁점 · 요구사항 · 의견을 간단히
const IssueDetail = ({
  issue,
  position,
  isReadOnly,
  onBack,
  onRequirementSelect,
}: IssueDetailProps) => {
  const navigate = useNavigate();
  const detailQuery = useIssue(issue.issueId);
  const detail = detailQuery.data;
  const isOpen = detail ? !detail.decision && !detail.closeReason : false;
  const daysLeft = detail?.deadline ? daysUntil(detail.deadline) : null;
  const deadlineText =
    detail?.deadline && daysLeft !== null
      ? daysLeft === 0
        ? '결정 기한 오늘'
        : daysLeft < 0
          ? `결정 기한 ${formatMonthDay(detail.deadline)} 지남`
          : `결정 기한 ${formatMonthDay(detail.deadline)}`
      : null;
  const blockedCount = detail?.blockedTasks.length ?? 0;
  const canWriteOpinion =
    detail?.myRequest !== null &&
    detail?.myRequest !== undefined &&
    !detail.myRequest.answered &&
    detail.permissions.canWriteOpinion;
  const openIssuePage = () => navigate(`/issues/${issue.issueId}`);

  return (
    <div className="flex flex-col gap-3.5">
      {/* 왼쪽 몇째 / 전체, 오른쪽 목록으로. 목록 화면 '접기 →'와 같은 자리 (우측 패널 수정 의견) */}
      <div className={PANEL_TOP_ROW_CLASS}>
        <p className="flex-1 text-xs leading-normal text-fg-sub">
          {position.index > 0 && `${position.index} / ${position.total}`}
        </p>
        <button type="button" onClick={onBack} className={PANEL_TOP_LINK_CLASS}>
          목록 →
        </button>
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
          {issue.fields.length > 0 &&
            ` · ${issue.fields.map((field) => FIELD_LABEL[field]).join(', ')}`}
        </p>
      </div>

      {/* 쟁점 설명 한 줄 (설명이 없으면 제목) */}
      <h2 className={SECTION_TITLE}>{issue.summary || issue.title}</h2>

      {detailQuery.isPending ? (
        <p role="status" className="py-6 text-center text-[13px] text-fg-sub">
          불러오는 중이에요…
        </p>
      ) : detailQuery.isError || !detail ? (
        <div className="flex flex-col items-center gap-2 py-6 text-center">
          <p className="text-[13px] text-fg-sub">
            {getErrorMessage(detailQuery.error)}
          </p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => void detailQuery.refetch()}
          >
            다시 시도
          </Button>
        </div>
      ) : (
        <>
          {detail.requirements.length > 0 && (
            <ul className="flex flex-col gap-2">
              {detail.requirements.map((requirement) => (
                <li key={requirement.requirementId}>
                  <button
                    type="button"
                    onClick={() => onRequirementSelect(requirement.label)}
                    className="w-full cursor-pointer rounded-lg bg-fill px-3 py-2 text-left text-[13px] leading-normal hover:bg-secondary"
                  >
                    <NumberBadge no={issue.no} className="mr-1" />
                    {requirement.label} {requirement.text}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <hr className="border-line" />

          <section className="flex flex-col gap-3.5">
            <h3 className={SECTION_TITLE}>
              의견 {detail.opinions.answered}/{detail.opinions.requested}
            </h3>
            {detail.opinions.items.length === 0 ? (
              <p className="text-[13px] leading-normal text-fg-sub">
                {detail.opinions.requested === 0
                  ? '아직 의견을 요청하지 않았어요'
                  : '아직 도착한 의견이 없어요'}
              </p>
            ) : (
              detail.opinions.items.map((opinion) => (
                <div key={opinion.opinionId} className="flex gap-2.5">
                  <Avatar name={opinion.name} />
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5 leading-normal">
                    <p className="text-xs text-fg-muted">
                      <span className="font-medium text-fg">
                        {opinion.name}
                      </span>
                      {'  '}
                      {opinion.jobs.map((job) => JOB_LABEL[job]).join(', ')}
                      {' · '}
                      {formatMonthDay(opinion.answeredAt.slice(0, 10))}
                    </p>
                    {/* 세 줄 넘는 의견은 줄여서 보여주고 전체는 이슈 화면에서 */}
                    <p className="line-clamp-3 text-[13px] whitespace-pre-wrap">
                      {opinion.body}
                    </p>
                  </div>
                </div>
              ))
            )}
          </section>

          {isOpen && (deadlineText || blockedCount > 0) && (
            <p
              className={
                daysLeft !== null && daysLeft <= 0
                  ? 'text-[13px] leading-normal font-medium text-conflict'
                  : 'text-[13px] leading-normal text-fg-sub'
              }
            >
              {[
                deadlineText,
                blockedCount > 0 && `막힌 태스크 ${blockedCount}개`,
              ]
                .filter(Boolean)
                .join(' · ')}
            </p>
          )}

          {isOpen && !isReadOnly && detail.permissions.canDecide ? (
            <Button size="lg" className="w-full" onClick={openIssuePage}>
              결정하기
            </Button>
          ) : isOpen && !isReadOnly && canWriteOpinion ? (
            <Button size="lg" className="w-full" onClick={openIssuePage}>
              의견 작성
            </Button>
          ) : (
            <Button
              variant="outline"
              size="lg"
              className="w-full"
              onClick={openIssuePage}
            >
              이슈 자세히 보기
            </Button>
          )}
        </>
      )}
    </div>
  );
};

export default IssueDetail;
