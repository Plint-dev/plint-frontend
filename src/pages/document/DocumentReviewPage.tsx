import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';

import IssueDetail from '@/components/review/IssueDetail';
import IssueList from '@/components/review/IssueList';
import { CONFLICT_TYPE_LABEL } from '@/components/review/reviewLabels';
import RequirementForm from '@/components/review/RequirementForm';
import ReviewDocument from '@/components/review/ReviewDocument';
import ReviewGuideDialog from '@/components/review/ReviewGuideDialog';
import ReviewSidePanel, {
  PANEL_MIN_WIDTH,
} from '@/components/review/ReviewSidePanel';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Button from '@/components/ui/Button';
import Dropdown from '@/components/ui/Dropdown';
import DropdownItem from '@/components/ui/DropdownItem';
import SegmentedControl from '@/components/ui/SegmentedControl';
import StatusDot from '@/components/ui/StatusDot';
import useToast from '@/components/ui/useToast';
import {
  canAddRequirement,
  canDecideIssue,
  canUploadDocument,
} from '@/lib/permission';
import { MOCK_LAYOUT } from '@/mocks/layout';
import {
  MOCK_HAS_DOCUMENT,
  MOCK_NEXT_ISSUE_LABEL,
  MOCK_NEXT_REQUIREMENT_LABEL,
  MOCK_REVIEW_DOCUMENT,
  MOCK_REVIEW_ISSUES,
  MOCK_REVIEW_VERSIONS,
  REVIEW_FIELD_LABEL,
} from '@/mocks/review';
import { JOB } from '@/types/code';

import type { IssueStatusTab } from '@/components/review/IssueList';
import type { RequirementDraft } from '@/components/review/RequirementForm';
import type { SentenceOverride } from '@/components/review/ReviewDocument';
import type { ConflictType, ReviewField, ReviewSentence } from '@/mocks/review';
import type { Job } from '@/types/code';

type FieldFilter = 'ALL' | ReviewField;

type PanelView =
  | { kind: 'list' }
  | { kind: 'detail'; issueNo: number }
  | { kind: 'form'; sentence: ReviewSentence; draft?: RequirementDraft };

// 내 직무의 담당 분야 (관리자가 아니면 '담당' 탭 기본값)
const JOB_FIELD: Record<Job, ReviewField> = {
  [JOB.PLANNER]: 'POLICY',
  [JOB.DESIGN]: 'UX',
  [JOB.FRONTEND]: 'TECH',
  [JOB.BACKEND]: 'TECH',
  [JOB.QA]: 'TECH',
};

const GUIDE_HIDDEN_KEY = 'plint:review-guide-hidden';

const readGuideHidden = () => {
  try {
    return localStorage.getItem(GUIDE_HIDDEN_KEY) === 'true';
  } catch {
    return false;
  }
};

const scrollToSentence = (sentenceId: string) =>
  document
    .querySelector(`[data-sentence-id="${sentenceId}"]`)
    ?.scrollIntoView({ behavior: 'smooth', block: 'center' });

const DocumentIcon = () => (
  <svg
    width={32}
    height={32}
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
    className="text-fg-muted"
  >
    <path
      d="M9 4h10l7 7v15a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z"
      stroke="currentColor"
      strokeWidth="1.5"
    />
    <path d="M19 4v7h7" stroke="currentColor" strokeWidth="1.5" />
  </svg>
);

// 04 원문 검토: 목록 · 상세 (04b·04c·04h·04i), 이전 버전 (04g·04j),
// 처음 안내 창 (04a), 문장 골라 요구사항 추가 · 제안 (04d~04f), 기획서 없음 (04k)
const DocumentReviewPage = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  // TODO: authStore 연결 후 로그인 사용자 값으로 교체
  const { jobs, isAdmin } = MOCK_LAYOUT;
  const viewer = { jobs, isAdmin };
  const myField = JOB_FIELD[jobs[0]];
  const canAdd = canAddRequirement(viewer);
  // 고칠 수 있는 기획은 '원문 검토', 그 외는 읽고 제안만 하므로 '원문 확인'
  const pageTitle = canAdd ? '원문 검토' : '원문 확인';

  const [versionId, setVersionId] = useState(MOCK_REVIEW_VERSIONS[0].id);
  // 관리자는 전체로, 그 외는 내 담당 분야로 시작
  const [fieldFilter, setFieldFilter] = useState<FieldFilter>(
    isAdmin ? 'ALL' : myField,
  );
  const [typeFilter, setTypeFilter] = useState<ConflictType | 'ALL'>('ALL');
  const [statusTab, setStatusTab] = useState<IssueStatusTab>('OPEN');
  const [panelView, setPanelView] = useState<PanelView>({ kind: 'list' });
  const [hoveredIssueNo, setHoveredIssueNo] = useState<number | null>(null);
  const [panelWidth, setPanelWidth] = useState(PANEL_MIN_WIDTH + 40);
  const [isPanelCollapsed, setIsPanelCollapsed] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(() => !readGuideHidden());
  const [overrides, setOverrides] = useState<Record<string, SentenceOverride>>(
    {},
  );
  const [proposalCounts, setProposalCounts] = useState<Record<string, number>>(
    () =>
      Object.fromEntries(
        MOCK_REVIEW_DOCUMENT.flatMap((block) =>
          block.type === 'paragraph'
            ? block.sentences
                .filter((sentence) => sentence.proposalCount)
                .map((sentence) => [sentence.id, sentence.proposalCount ?? 0])
            : [],
        ),
      ),
  );

  const version =
    MOCK_REVIEW_VERSIONS.find((item) => item.id === versionId) ??
    MOCK_REVIEW_VERSIONS[0];
  const isReadOnly = !version.isLatest;

  // 문서에 처음 나온 순서 (같은 심각도면 이 순서로 정렬)
  const documentOrder = useMemo(() => {
    const order: number[] = [];
    MOCK_REVIEW_DOCUMENT.forEach((block) => {
      const nos =
        block.type === 'paragraph'
          ? block.sentences.map((sentence) => sentence.issueNo)
          : block.type === 'missing'
            ? [block.issueNo]
            : [];
      nos.forEach((no) => {
        if (no !== undefined && !order.includes(no)) order.push(no);
      });
    });
    return order;
  }, []);

  const severeIssueNos = new Set(
    MOCK_REVIEW_ISSUES.filter((issue) => issue.isSevere).map(
      (issue) => issue.no,
    ),
  );
  const fieldIssues = MOCK_REVIEW_ISSUES.filter(
    (issue) => fieldFilter === 'ALL' || issue.fields.includes(fieldFilter),
  );
  const sortedIssues = [...fieldIssues]
    .filter((issue) => typeFilter === 'ALL' || issue.type === typeFilter)
    .sort((a, b) => {
      if (a.isSevere !== b.isSevere) return a.isSevere ? -1 : 1;
      const rank = (no: number) =>
        documentOrder.includes(no) ? documentOrder.indexOf(no) : 99 + no;
      return rank(a.no) - rank(b.no);
    });
  const visibleIssues = sortedIssues.filter((issue) =>
    statusTab === 'ALL'
      ? true
      : statusTab === 'OPEN'
        ? !issue.isResolved
        : issue.isResolved,
  );
  const openIssues = sortedIssues.filter((issue) => !issue.isResolved);
  const hiddenCount =
    fieldFilter === 'ALL'
      ? 0
      : MOCK_REVIEW_ISSUES.filter(
          (issue) => !issue.isResolved && !issue.fields.includes(fieldFilter),
        ).length;

  const closeGuide = () => setIsGuideOpen(false);
  const hideGuide = () => {
    try {
      localStorage.setItem(GUIDE_HIDDEN_KEY, 'true');
    } catch {
      // 저장이 막힌 브라우저면 이번만 닫힘
    }
    setIsGuideOpen(false);
  };

  const selectIssue = (issueNo: number) => {
    setPanelView({ kind: 'detail', issueNo });
    setIsPanelCollapsed(false);
  };

  // TODO: 요구사항 추가(REQ-04) · 되돌리기(REQ-06) · 이슈 올리기(ISS-02) API 연결
  const handleSubmit = (sentence: ReviewSentence, draft: RequirementDraft) => {
    setPanelView({ kind: 'list' });
    window.getSelection()?.removeAllRanges();

    if (canAdd) {
      const label = MOCK_NEXT_REQUIREMENT_LABEL;
      setOverrides((prev) => ({
        ...prev,
        [sentence.id]: { text: draft.text, addedLabel: label },
      }));
      showToast({
        message: `${label} 요구사항을 추가했어요`,
        action: {
          label: '되돌리기',
          onClick: () => {
            setOverrides((prev) => {
              const next = { ...prev };
              delete next[sentence.id];
              return next;
            });
            setPanelView({ kind: 'form', sentence, draft });
          },
        },
      });
      return;
    }

    setProposalCounts((prev) => ({
      ...prev,
      [sentence.id]: (prev[sentence.id] ?? 0) + 1,
    }));
    showToast({
      message: `${MOCK_NEXT_ISSUE_LABEL} 이슈로 올렸어요`,
      action: {
        label: '이슈 보기',
        onClick: () => navigate(`/issues?q=${MOCK_NEXT_ISSUE_LABEL}`),
      },
    });
  };

  if (!MOCK_HAS_DOCUMENT) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-2 text-center leading-normal">
        <DocumentIcon />
        <p className="mt-1 text-base font-semibold">아직 기획서가 없어요</p>
        <p className="text-[13px] text-fg-sub">
          기획자가 올리면 여기에서 볼 수 있어요
        </p>
        {canUploadDocument(viewer) && (
          <Button
            size="md"
            className="mt-3"
            onClick={() => navigate('/documents/upload')}
          >
            기획서 올리기
          </Button>
        )}
      </div>
    );
  }

  const activeIssueNo =
    panelView.kind === 'detail' ? panelView.issueNo : hoveredIssueNo;
  const detailIssue =
    panelView.kind === 'detail'
      ? MOCK_REVIEW_ISSUES.find((issue) => issue.no === panelView.issueNo)
      : undefined;
  const detailIndex = detailIssue
    ? openIssues.findIndex((issue) => issue.no === detailIssue.no) + 1
    : 0;
  const fieldOptions: { value: FieldFilter; label: string }[] = isAdmin
    ? [
        { value: 'ALL', label: '전체' },
        ...(Object.keys(REVIEW_FIELD_LABEL) as ReviewField[]).map((field) => ({
          value: field,
          label: REVIEW_FIELD_LABEL[field],
        })),
      ]
    : [
        { value: 'ALL', label: '전체' },
        { value: myField, label: REVIEW_FIELD_LABEL[myField] },
      ];
  const fieldLabel =
    fieldFilter === 'ALL' ? '전체' : REVIEW_FIELD_LABEL[fieldFilter];

  return (
    // 오른쪽 패널을 화면 끝까지 붙이려고 레이아웃 여백을 상쇄
    <div className="-mx-8 -my-10 flex min-h-[calc(100vh-3.5rem)]">
      <div className="flex min-w-0 flex-1 flex-col gap-6 px-8 py-10">
        <div className="flex items-center gap-3">
          <h1 className="text-[26px] leading-normal font-semibold tracking-[-0.02em]">
            {pageTitle}
          </h1>
          <Dropdown
            triggerLabel={`버전 선택, 현재 ${version.label}`}
            triggerClassName="flex h-8 cursor-pointer items-center gap-1 rounded-lg bg-secondary px-2.5 text-[13px] leading-normal font-medium"
            trigger={
              <>
                {version.label}
                <ArrowDownIcon size={12} />
              </>
            }
          >
            {MOCK_REVIEW_VERSIONS.map((item) => (
              <DropdownItem
                key={item.id}
                isSelected={item.id === versionId}
                onClick={() => {
                  setVersionId(item.id);
                  // 이전 버전으로 바꾸면 쓰던 요구사항 패널은 닫음
                  if (!item.isLatest && panelView.kind === 'form')
                    setPanelView({ kind: 'list' });
                }}
              >
                {item.label}
                {item.isLatest && ' (최신)'}
              </DropdownItem>
            ))}
          </Dropdown>
          {isReadOnly ? (
            <StatusDot color="gray" label="이전 버전 · 읽기 전용" />
          ) : (
            <StatusDot color="green" label="최신 버전" />
          )}
          <span className="flex-1" />
          {!isReadOnly && canUploadDocument(viewer) && (
            <Button
              variant="outline"
              size="sm"
              className="h-auto px-3.5 py-[9px]"
              onClick={() => navigate('/documents/new-version')}
            >
              새 버전 올리기
            </Button>
          )}
        </div>

        <div className="flex items-center gap-3">
          <p className="text-xs leading-normal text-fg-sub">
            {isAdmin ? '분야' : '담당'}
          </p>
          <SegmentedControl
            label={isAdmin ? '분야' : '담당'}
            value={fieldFilter}
            onChange={setFieldFilter}
            options={fieldOptions}
          />
          <span aria-hidden="true" className="h-5 w-px bg-disabled-bg" />
          <Dropdown
            triggerLabel={`이슈 유형, 현재 ${typeFilter === 'ALL' ? '전체' : CONFLICT_TYPE_LABEL[typeFilter]}`}
            triggerClassName="flex h-9 cursor-pointer items-center gap-1 rounded-lg bg-secondary px-3.5 text-[13px] leading-normal text-fg-sub"
            trigger={
              <>
                {typeFilter === 'ALL'
                  ? '이슈 유형'
                  : CONFLICT_TYPE_LABEL[typeFilter]}
                <ArrowDownIcon size={13} />
              </>
            }
          >
            <DropdownItem
              isSelected={typeFilter === 'ALL'}
              onClick={() => setTypeFilter('ALL')}
            >
              전체
            </DropdownItem>
            {(Object.keys(CONFLICT_TYPE_LABEL) as ConflictType[]).map(
              (type) => (
                <DropdownItem
                  key={type}
                  isSelected={typeFilter === type}
                  onClick={() => setTypeFilter(type)}
                >
                  {CONFLICT_TYPE_LABEL[type]}
                </DropdownItem>
              ),
            )}
          </Dropdown>
        </div>

        <ReviewDocument
          blocks={MOCK_REVIEW_DOCUMENT}
          focusField={fieldFilter === 'ALL' ? null : fieldFilter}
          severeIssueNos={severeIssueNos}
          activeIssueNo={activeIssueNo}
          selectedSentenceId={
            panelView.kind === 'form' ? panelView.sentence.id : null
          }
          overrides={overrides}
          proposalCounts={proposalCounts}
          isReadOnly={isReadOnly}
          selectLabel={canAdd ? '요구사항 추가' : '요구사항 제안'}
          // 기획이 아니면 요구사항 문장(R-번호)에서만 제안할 수 있음
          canSelectSentence={(sentence) =>
            canAdd || Boolean(sentence.requirementLabel)
          }
          onIssueHover={setHoveredIssueNo}
          onIssueSelect={selectIssue}
          onSentenceSelect={(sentence) => {
            setPanelView({ kind: 'form', sentence });
            setIsPanelCollapsed(false);
          }}
          onSelectBlocked={() =>
            showToast({
              type: 'info',
              message: '밑줄 있는 요구사항 문장에서만 제안할 수 있어요.',
            })
          }
        />
      </div>

      <ReviewSidePanel
        width={panelWidth}
        isCollapsed={isPanelCollapsed}
        collapsedLabel={`확인할 문제 ${openIssues.length}개`}
        onWidthChange={setPanelWidth}
        onCollapsedChange={setIsPanelCollapsed}
      >
        {panelView.kind === 'form' ? (
          <RequirementForm
            key={panelView.sentence.id}
            mode={canAdd ? 'add' : 'propose'}
            sentence={panelView.sentence}
            initialDraft={panelView.draft}
            onCancel={() => {
              setPanelView({ kind: 'list' });
              window.getSelection()?.removeAllRanges();
            }}
            onSubmit={(draft) => handleSubmit(panelView.sentence, draft)}
            onSentenceShow={scrollToSentence}
          />
        ) : (
          <div className="flex flex-col gap-3.5">
            {/* 상세에서는 '← 목록'이 맨 위라 분야 줄을 빼 */}
            {!detailIssue && (
              <>
                <div className="flex items-center leading-snug">
                  <p className="flex-1 text-xs text-fg-muted">
                    {isAdmin ? '분야' : '담당'} ·{' '}
                    <span className="font-medium text-fg">{fieldLabel}</span>
                  </p>
                  <button
                    type="button"
                    aria-label={`${pageTitle} 화면 보는 법`}
                    onClick={() => setIsGuideOpen(true)}
                    className="flex size-[22px] cursor-pointer items-center justify-center rounded-full border-[1.2px] border-border-strong text-xs font-semibold text-fg-sub"
                  >
                    i
                  </button>
                </div>
              </>
            )}
            {detailIssue ? (
              <IssueDetail
                issue={detailIssue}
                position={{ index: detailIndex, total: openIssues.length }}
                isAdminView={isAdmin}
                canDecide={canDecideIssue(viewer, {
                  hasRequirement: detailIssue.requirements.length > 0,
                })}
                isReadOnly={isReadOnly}
                onBack={() => setPanelView({ kind: 'list' })}
                onQuoteSelect={scrollToSentence}
              />
            ) : (
              <>
                <div className="flex items-center leading-normal">
                  <h2 className="flex-1 text-[15px] font-semibold">
                    확인할 문제 {openIssues.length}개
                  </h2>
                  <button
                    type="button"
                    onClick={() => setIsPanelCollapsed(true)}
                    className="flex h-11 cursor-pointer items-center px-2 text-[13px] font-medium text-fg-sub"
                  >
                    접기 <span className="ml-0.5 text-lg">›</span>
                  </button>
                </div>
                <IssueList
                  issues={fieldIssues}
                  visibleIssues={visibleIssues}
                  statusTab={statusTab}
                  activeIssueNo={activeIssueNo}
                  hiddenCount={hiddenCount}
                  onStatusTabChange={setStatusTab}
                  onIssueHover={setHoveredIssueNo}
                  onIssueSelect={selectIssue}
                  onShowAll={() => setFieldFilter('ALL')}
                />
              </>
            )}
          </div>
        )}
      </ReviewSidePanel>

      <ReviewGuideDialog
        isOpen={isGuideOpen}
        title={pageTitle}
        showsDimmedGuide={!isAdmin}
        onClose={closeGuide}
        onHide={hideGuide}
      />
    </div>
  );
};

export default DocumentReviewPage;
