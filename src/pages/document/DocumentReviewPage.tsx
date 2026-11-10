import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import AnalysisBanner from '@/components/document/AnalysisBanner';
import IssueList from '@/components/review/IssueList';
import NewVersionBanner from '@/components/review/NewVersionBanner';
import NewVersionMatchForm from '@/components/review/NewVersionMatchForm';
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
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import { useMember } from '@/features/auth/member';
import { useReview, useVersion, useVersions } from '@/features/document/hooks';
import { toIssueListItems, toReviewBlocks } from '@/features/document/review';
import { useCurrentProject } from '@/features/team/hooks';
import { useCreateIssue } from '@/features/issue/hooks';
import { getErrorMessage } from '@/lib/apiError';
import { canAddRequirement, canUploadDocument } from '@/lib/permission';
import {
  MOCK_NEW_VERSION,
  MOCK_NEW_VERSION_CHECKS,
  MOCK_NEXT_REQUIREMENT_LABEL,
  MOCK_REVIEW_DOCUMENT,
  REVIEW_FIELD_LABEL,
} from '@/mocks/review';
import { useTeamStore } from '@/store/teamStore';
import { JOB } from '@/types/code';

import type { IssueStatusTab } from '@/components/review/IssueList';
import type { RequirementDraft } from '@/components/review/RequirementForm';
import type { SentenceOverride } from '@/components/review/ReviewDocument';
import type {
  ConflictType,
  NewVersionMatch,
  ReviewBlock,
  ReviewField,
  ReviewSentence,
  ReviewVersion,
} from '@/mocks/review';
import type { IssueType } from '@/features/issue/types';
import type { Job } from '@/types/code';

type FieldFilter = 'ALL' | ReviewField;

// 문제를 고르면 이슈 화면으로 이동하므로 패널은 목록 · 요구사항 추가만
type PanelView =
  | { kind: 'list' }
  | { kind: 'form'; sentence: ReviewSentence; draft?: RequirementDraft };

// 제안 이슈 타입: 고른 분야의 첫 번째로 (정책 · 화면 · 기술)
const FIELD_ISSUE_TYPE: Record<ReviewField, IssueType> = {
  POLICY: 'POLICY',
  UX: 'DESIGN',
  TECH: 'DEV',
};

// 내 직무의 담당 분야 (관리자가 아니면 '담당' 탭 기본값)
const JOB_FIELD: Record<Job, ReviewField> = {
  [JOB.PLANNER]: 'POLICY',
  [JOB.DESIGN]: 'UX',
  [JOB.FRONTEND]: 'TECH',
  [JOB.BACKEND]: 'TECH',
  [JOB.QA]: 'TECH',
};

// 06a 새 버전 올리기에서 넘어온 경우 · 요구사항(08) · 버전 비교(05)에서 R-번호로 넘어온 경우
// versionId: 버전 ID 또는 버전 이름(v1.1)
interface ReviewLocationState {
  isNewVersion?: boolean;
  requirement?: string;
  versionId?: string;
}

const findSentenceId = (blocks: ReviewBlock[], label: string) =>
  blocks
    .flatMap((block) => (block.type === 'paragraph' ? block.sentences : []))
    .find((sentence) => sentence.requirementLabel === label)?.id ?? null;

// 새 버전 원문: 확인할 문장은 새 문장으로, 확인을 마친 문장은 고른 결과대로 바꿈
const toNewVersionBlocks = (
  matches: Record<string, NewVersionMatch>,
): ReviewBlock[] =>
  MOCK_REVIEW_DOCUMENT.map((block) => {
    if (block.type !== 'paragraph') return block;
    return {
      ...block,
      sentences: block.sentences.map((sentence) => {
        const check = MOCK_NEW_VERSION_CHECKS.find(
          (item) => item.sentenceId === sentence.id,
        );
        if (!check) return sentence;
        const match = matches[sentence.id];
        return {
          ...sentence,
          text: check.after,
          isChanged: Boolean(match),
          requirementLabel: match === 'NEW' ? check.newLabel : check.label,
        };
      }),
    };
  });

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

// 04 원문 검토: 목록 (04b·04c·04h·04i, 문제를 고르면 이슈 화면으로), 이전 버전 (04g·04j),
// 처음 안내 창 (04a), 문장 골라 요구사항 추가 · 제안 (04d~04f), 기획서 없음 (04k),
// 새 버전 확인 (06b~06e)
const DocumentReviewPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const showApiError = useApiErrorToast();
  const { jobs, isAdmin } = useMember().team;
  const { projectsQuery, projects, project } = useCurrentProject();
  const createIssue = useCreateIssue(project?.projectId);
  // 방금 만든 프로젝트를 골랐는데 목록이 아직 예전 것이면 새 목록을 기다림 (빈 화면 · 다른 프로젝트가 잠깐 보이지 않게)
  const currentProjectId = useTeamStore((state) => state.currentProjectId);
  const isProjectSyncing =
    projectsQuery.isFetching &&
    currentProjectId !== null &&
    !projects.some((item) => item.projectId === currentProjectId);
  const viewer = { jobs, isAdmin };
  const myField = JOB_FIELD[jobs[0]];
  const canAdd = canAddRequirement(viewer);
  // 고칠 수 있는 기획은 '원문 검토', 그 외는 읽고 제안만 하므로 '원문 확인'
  const pageTitle = canAdd ? '원문 검토' : '원문 확인';

  const locationState = location.state as ReviewLocationState | null;
  // TODO: 새 버전 확인 목록(DOC-12) API 연결. 지금은 06a에서 넘어오면 확인을 시작함
  const [isNewVersion] = useState(() => Boolean(locationState?.isNewVersion));
  // R-번호로 넘어오면 그 요구사항 문장을 강조 (문장을 고르면 강조를 풂)
  const [focusLabel, setFocusLabel] = useState(
    () => locationState?.requirement ?? null,
  );
  const scrolledLabelRef = useRef<string | null>(null);
  const [matches, setMatches] = useState<Record<string, NewVersionMatch>>({});
  const [activeCheckId, setActiveCheckId] = useState<string | null>(null);
  const versionsQuery = useVersions(project?.projectId);
  // 새 버전 확인이 남은 버전은 고를 수 없음
  const serverVersions: ReviewVersion[] = (versionsQuery.data ?? [])
    .filter((item) => item.selectable)
    .map((item) => ({
      id: String(item.versionId),
      label: item.version,
      isLatest: item.latest,
    }));
  // TODO: #49 새 버전 확인(DOC-12 · 13) 연결 전까지 06a에서 넘어오면 목업 새 버전을 맨 앞에 둠
  const versions: ReviewVersion[] = isNewVersion
    ? [
        {
          id: MOCK_NEW_VERSION.toLabel,
          label: MOCK_NEW_VERSION.toLabel,
          isLatest: true,
        },
        ...serverVersions.map((item) => ({ ...item, isLatest: false })),
      ]
    : serverVersions;
  // 삭제된 요구사항처럼 앞 버전에서 봐야 하면 그 버전으로 시작 (없으면 최신)
  const [versionId, setVersionId] = useState<string | null>(null);
  const version =
    versions.find((item) => item.id === versionId) ??
    versions.find(
      (item) =>
        item.id === locationState?.versionId ||
        item.label === locationState?.versionId,
    ) ??
    versions[0];
  const isMockVersion =
    isNewVersion && version?.id === MOCK_NEW_VERSION.toLabel;
  const serverVersionId = version && !isMockVersion ? Number(version.id) : null;
  const detailQuery = useVersion(serverVersionId);
  const isAnalyzed = detailQuery.data?.status === 'READY';
  // 관리자는 전체로, 그 외는 내 담당 분야로 시작
  const [fieldFilter, setFieldFilter] = useState<FieldFilter>(
    isAdmin ? 'ALL' : myField,
  );
  const [typeFilter, setTypeFilter] = useState<ConflictType | 'ALL'>('ALL');
  const [statusTab, setStatusTab] = useState<IssueStatusTab>('OPEN');
  const reviewQuery = useReview(
    serverVersionId,
    { field: fieldFilter, status: statusTab },
    isAnalyzed,
  );
  const review = isAnalyzed ? reviewQuery.data : undefined;
  const [panelView, setPanelView] = useState<PanelView>({ kind: 'list' });
  const [hoveredIssueNo, setHoveredIssueNo] = useState<number | null>(null);
  const [panelWidth, setPanelWidth] = useState(PANEL_MIN_WIDTH + 40);
  const [isPanelCollapsed, setIsPanelCollapsed] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(() => !readGuideHidden());
  const [overrides, setOverrides] = useState<Record<string, SentenceOverride>>(
    {},
  );
  // TODO: 제안 수는 DOC-10에 없음. 이슈 올리기(ISS-02) 연결 때 서버 값으로
  const [proposalCounts, setProposalCounts] = useState<Record<string, number>>(
    {},
  );

  const isReadOnly = !version?.isLatest;
  const isNewVersionShown = isMockVersion;
  const confirmedCheckIds = new Set(Object.keys(matches));
  const pendingChecks = MOCK_NEW_VERSION_CHECKS.filter(
    (check) => !confirmedCheckIds.has(check.sentenceId),
  );
  const isCheckingNewVersion = isNewVersionShown && pendingChecks.length > 0;
  const activeCheck = isCheckingNewVersion
    ? MOCK_NEW_VERSION_CHECKS.find(
        (check) => check.sentenceId === activeCheckId,
      )
    : undefined;
  const projectName = project?.name ?? '';
  const detail = detailQuery.data;
  const serverBlocks = useMemo(
    () => (detail ? toReviewBlocks(projectName, detail.content, review) : []),
    [projectName, detail, review],
  );
  const documentBlocks = isNewVersionShown
    ? toNewVersionBlocks(matches)
    : serverBlocks;

  // 밑줄(요구사항 번호)은 분석 결과가 와야 생기므로 그때 문장을 찾음
  const focusedSentenceId =
    focusLabel && review ? findSentenceId(serverBlocks, focusLabel) : null;

  // 강조할 문장을 처음 찾으면 한 번만 스크롤
  useEffect(() => {
    if (!focusedSentenceId || scrolledLabelRef.current === focusLabel) return;
    scrolledLabelRef.current = focusLabel;
    scrollToSentence(focusedSentenceId);
  }, [focusedSentenceId, focusLabel]);

  // 서버가 심각도 높은 순 → 문서 순으로 정렬해 줌. 이슈 유형은 화면에서 거름
  const issues = toIssueListItems(
    review?.issues ?? [],
    statusTab === 'RESOLVED',
  );
  const severeIssueNos = new Set(
    issues.filter((issue) => issue.isSevere).map((issue) => issue.no),
  );
  const visibleIssues = issues.filter(
    (issue) => typeFilter === 'ALL' || issue.type === typeFilter,
  );
  const progress = review?.progress ?? { open: 0, resolved: 0, total: 0 };
  const hiddenCount = review?.hiddenOtherField ?? 0;

  const closeGuide = () => setIsGuideOpen(false);
  const hideGuide = () => {
    try {
      localStorage.setItem(GUIDE_HIDDEN_KEY, 'true');
    } catch {
      // 저장이 막힌 브라우저면 이번만 닫힘
    }
    setIsGuideOpen(false);
  };

  // 문제(밑줄 번호 · 목록)를 고르면 이슈 화면으로
  const selectIssue = (issueNo: number) => {
    const issue = issues.find((item) => item.no === issueNo);
    if (issue) navigate(`/issues/${issue.issueId}`);
  };

  // TODO: 요구사항 추가(REQ-04) · 되돌리기(REQ-06) · 이슈 올리기(ISS-02) API 연결
  const closeForm = () => {
    setPanelView({ kind: 'list' });
    window.getSelection()?.removeAllRanges();
  };

  const handleSubmit = (sentence: ReviewSentence, draft: RequirementDraft) => {
    if (canAdd) {
      closeForm();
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

    // 기획이 아니면 고른 문장을 바꾸자는 이슈로 올림 (ISS-02, 원문 인용 · 제안 문장)
    // 올리기에 성공했을 때만 패널을 닫음 (실패하면 쓰던 제안을 그대로 둠)
    if (serverVersionId === null || sentence.start === undefined) {
      showToast({
        type: 'error',
        message: '최신 버전 원문에서만 문장을 골라 올릴 수 있어요.',
      });
      return;
    }
    createIssue.mutate(
      {
        title: `${sentence.requirementLabel ?? '원문'} 문장 수정 제안`,
        issueType: FIELD_ISSUE_TYPE[draft.fields[0] ?? 'POLICY'],
        description: draft.reason,
        quote: {
          versionId: serverVersionId,
          start: sentence.start,
          end: sentence.start + sentence.text.length,
          text: sentence.text,
          proposedText: draft.text,
        },
      },
      {
        onSuccess: ({ issueId, label }) => {
          closeForm();
          setProposalCounts((prev) => ({
            ...prev,
            [sentence.id]: (prev[sentence.id] ?? 0) + 1,
          }));
          showToast({
            message: `${label} 이슈로 올렸어요`,
            action: {
              label: '이슈 보기',
              onClick: () => navigate(`/issues/${issueId}`),
            },
          });
        },
        onError: showApiError,
      },
    );
  };

  // TODO: 새 버전 확인 결과(DOC-13) API 연결. 다 마치면 새 버전 기준으로 문제를 다시 찾음
  const handleMatchConfirm = (sentenceId: string, match: NewVersionMatch) => {
    const nextMatches = { ...matches, [sentenceId]: match };
    setMatches(nextMatches);
    // 새로 생긴 문장으로 처리하면 앞 문장의 제안은 종료됨
    const check = MOCK_NEW_VERSION_CHECKS.find(
      (item) => item.sentenceId === sentenceId,
    );
    setProposalCounts((prev) => ({
      ...prev,
      [sentenceId]: match === 'NEW' ? 0 : (check?.proposalCount ?? 0),
    }));
    const nextCheck = MOCK_NEW_VERSION_CHECKS.find(
      (check) => !(check.sentenceId in nextMatches),
    );
    setActiveCheckId(nextCheck?.sentenceId ?? null);
    if (nextCheck) {
      scrollToSentence(nextCheck.sentenceId);
      return;
    }
    showToast({
      message: `새 버전 확인을 마쳤어요. ${MOCK_NEW_VERSION.toLabel} 기준으로 문제를 다시 찾았어요.`,
      action: {
        label: '버전 비교 보기',
        onClick: () =>
          navigate('/documents/compare', {
            state: {
              fromId: MOCK_NEW_VERSION.fromLabel,
              toId: MOCK_NEW_VERSION.toLabel,
              isNewVersionChecked: true,
            },
          }),
      },
    });
  };

  if (
    projectsQuery.isPending ||
    isProjectSyncing ||
    (versionsQuery.isPending && project)
  ) {
    return null;
  }
  const listError = projectsQuery.error ?? versionsQuery.error;
  if (listError) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
        <p className="text-sm text-fg-sub">{getErrorMessage(listError)}</p>
        <Button
          variant="outline"
          onClick={() =>
            void (projectsQuery.isError
              ? projectsQuery.refetch()
              : versionsQuery.refetch())
          }
        >
          다시 시도
        </Button>
      </div>
    );
  }
  // 04k 기획서 없음 (프로젝트가 없거나 버전이 없음)
  if (!version) {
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

  const activeIssueNo = hoveredIssueNo;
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
            {versions.map((item) => (
              <DropdownItem
                key={item.id}
                isSelected={item.id === version.id}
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
          {!isReadOnly &&
            !isCheckingNewVersion &&
            canUploadDocument(viewer) && (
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

        {project && (
          <AnalysisBanner
            projectId={project.projectId}
            canRetry={canUploadDocument(viewer)}
          />
        )}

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

        {serverVersionId !== null && detailQuery.isPending && (
          <p role="status" className="py-20 text-center text-sm text-fg-sub">
            원문을 불러오는 중이에요…
          </p>
        )}
        {serverVersionId !== null && detailQuery.isError && (
          <div className="flex flex-col items-center gap-3 py-20 text-center">
            <p className="text-sm text-fg-sub">
              {getErrorMessage(detailQuery.error)}
            </p>
            <Button
              variant="outline"
              onClick={() => void detailQuery.refetch()}
            >
              다시 시도
            </Button>
          </div>
        )}
        {reviewQuery.isError && (
          <p role="alert" className="text-[13px] text-danger">
            확인할 문제를 불러오지 못했어요.{' '}
            {getErrorMessage(reviewQuery.error)}
          </p>
        )}
        <ReviewDocument
          blocks={documentBlocks}
          focusField={fieldFilter === 'ALL' ? null : fieldFilter}
          severeIssueNos={severeIssueNos}
          activeIssueNo={activeIssueNo}
          selectedSentenceId={
            panelView.kind === 'form'
              ? panelView.sentence.id
              : focusedSentenceId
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
            setFocusLabel(null);
            setPanelView({ kind: 'form', sentence });
            setIsPanelCollapsed(false);
          }}
          onSelectBlocked={() =>
            showToast({
              type: 'info',
              message: '밑줄 있는 요구사항 문장에서만 제안할 수 있어요.',
            })
          }
          banner={
            isCheckingNewVersion && (
              <NewVersionBanner
                fromLabel={MOCK_NEW_VERSION.fromLabel}
                toLabel={MOCK_NEW_VERSION.toLabel}
                checks={MOCK_NEW_VERSION_CHECKS}
                confirmedIds={confirmedCheckIds}
                activeId={activeCheckId}
                onSelect={(sentenceId) => {
                  setActiveCheckId(sentenceId);
                  setIsPanelCollapsed(false);
                  scrollToSentence(sentenceId);
                }}
              />
            )
          }
          newVersionCheck={
            isCheckingNewVersion
              ? { activeSentenceId: activeCheckId }
              : undefined
          }
        />
      </div>

      <ReviewSidePanel
        width={panelWidth}
        isCollapsed={isPanelCollapsed}
        collapsedLabel={
          isCheckingNewVersion
            ? `새 버전 확인 ${pendingChecks.length}개`
            : `확인할 문제 ${progress.open}개`
        }
        onWidthChange={setPanelWidth}
        onCollapsedChange={setIsPanelCollapsed}
      >
        {activeCheck ? (
          <NewVersionMatchForm
            key={activeCheck.sentenceId}
            check={activeCheck}
            fromLabel={MOCK_NEW_VERSION.fromLabel}
            toLabel={MOCK_NEW_VERSION.toLabel}
            position={{
              index: MOCK_NEW_VERSION_CHECKS.indexOf(activeCheck) + 1,
              total: MOCK_NEW_VERSION_CHECKS.length,
            }}
            initialMatch={
              matches[activeCheck.sentenceId] ?? activeCheck.recommended
            }
            onConfirm={(match) =>
              handleMatchConfirm(activeCheck.sentenceId, match)
            }
          />
        ) : isCheckingNewVersion ? (
          <div className="flex flex-col gap-3.5 leading-normal">
            <div className="flex items-center">
              <h2 className="flex-1 text-[15px] font-semibold">확인할 문제</h2>
              <button
                type="button"
                onClick={() => setIsPanelCollapsed(true)}
                className="flex h-11 cursor-pointer items-center px-2 text-[13px] font-medium text-fg-sub"
              >
                접기 <span className="ml-0.5 text-lg">›</span>
              </button>
            </div>
            <div className="flex flex-col items-center gap-1.5 rounded-xl bg-subtle px-5 py-8 text-center">
              <p className="text-sm font-medium">
                새 버전 확인을 마치면 보여요
              </p>
              <p className="text-xs text-fg-sub">
                원문 위의 새 버전 확인 {pendingChecks.length}개를 먼저 끝내
                주세요.
              </p>
            </div>
          </div>
        ) : panelView.kind === 'form' ? (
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
            <div className="flex items-center leading-normal">
              <h2 className="flex-1 text-[15px] font-semibold">
                확인할 문제 {progress.open}개
              </h2>
              <button
                type="button"
                onClick={() => setIsPanelCollapsed(true)}
                className="flex h-11 cursor-pointer items-center px-2 text-[13px] font-medium text-fg-sub"
              >
                접기 <span className="ml-0.5 text-lg">›</span>
              </button>
            </div>
            {isAnalyzed ? (
              <IssueList
                progress={progress}
                visibleIssues={visibleIssues}
                statusTab={statusTab}
                activeIssueNo={activeIssueNo}
                hiddenCount={hiddenCount}
                onStatusTabChange={setStatusTab}
                onIssueHover={setHoveredIssueNo}
                onIssueSelect={selectIssue}
                onShowAll={() => setFieldFilter('ALL')}
              />
            ) : (
              <div className="flex flex-col items-center gap-1.5 rounded-xl bg-subtle px-5 py-8 text-center leading-normal">
                <p className="text-sm font-medium">
                  AI 분석이 끝나면 확인할 문제를 보여 드려요
                </p>
                <p className="text-xs text-fg-sub">
                  분석 중에도 원문은 읽을 수 있어요.
                </p>
              </div>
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
