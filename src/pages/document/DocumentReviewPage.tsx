import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';

import AnalysisBanner from '@/components/document/AnalysisBanner';
import AnalysisStatusChip from '@/components/document/AnalysisStatusChip';
import AnalyzingPanel from '@/components/review/AnalyzingPanel';
import IssueDetail from '@/components/review/IssueDetail';
import IssueList from '@/components/review/IssueList';
import NewVersionBanner from '@/components/review/NewVersionBanner';
import NewVersionMatchForm from '@/components/review/NewVersionMatchForm';
import { CONFLICT_TYPE_LABEL } from '@/components/review/reviewLabels';
import RequirementForm from '@/components/review/RequirementForm';
import ReviewDocument from '@/components/review/ReviewDocument';
import ReviewGuideDialog from '@/components/review/ReviewGuideDialog';
import ReviewSidePanel, {
  PANEL_MIN_WIDTH,
  PANEL_TOP_LINK_CLASS,
  PANEL_TOP_ROW_CLASS,
} from '@/components/review/ReviewSidePanel';
import ArrowDownIcon from '@/components/ui/ArrowDownIcon';
import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import Dropdown from '@/components/ui/Dropdown';
import DropdownItem from '@/components/ui/DropdownItem';
import SegmentedControl from '@/components/ui/SegmentedControl';
import StatusDot from '@/components/ui/StatusDot';
import useApiErrorToast from '@/components/ui/useApiErrorToast';
import useToast from '@/components/ui/useToast';
import { filterChipClass } from '@/components/ui/filterChip';
import { useMember } from '@/features/auth/member';
import {
  useAcceptAiMatches,
  useChooseMatch,
  useCompleteMatches,
  useReview,
  useVersion,
  useVersionMatches,
  useVersions,
} from '@/features/document/hooks';
import {
  excludedChecksOf,
  findTextRange,
  toIssueListItems,
  toReviewBlocks,
} from '@/features/document/review';
import { useCurrentProject } from '@/features/team/hooks';
import { useCreateIssue } from '@/features/issue/hooks';
import {
  useAddRequirement,
  useUndoAddRequirement,
} from '@/features/requirement/hooks';
import { getErrorMessage, isApiError } from '@/lib/apiError';
import { documentUploadPath } from '@/lib/documentUploadPath';
import { canAddRequirement, canUploadDocument } from '@/lib/permission';
import { REVIEW_FIELD_LABEL } from '@/mocks/review';
import { useTeamStore } from '@/store/teamStore';
import { useRuleRecheckStore } from '@/store/ruleRecheckStore';
import { JOB } from '@/types/code';

import type { IssueStatusTab } from '@/components/review/IssueList';
import type { RequirementDraft } from '@/components/review/RequirementForm';
import type { SentenceOverride } from '@/components/review/ReviewDocument';
import type {
  ConflictType,
  ReviewBlock,
  ReviewField,
  ReviewSentence,
  ReviewVersion,
} from '@/mocks/review';
import type {
  EditorDoc,
  MatchChoice,
  VersionMatchItem,
} from '@/features/document/types';
import type { IssueType } from '@/features/issue/types';
import type { Job } from '@/types/code';

type FieldFilter = 'ALL' | ReviewField;

// 문제를 고르면 이슈 화면으로 이동하므로 패널은 목록 · 요구사항 추가만
type PanelView =
  | { kind: 'list' }
  // 04c 문제 상세 (이슈 화면으로 가기 전 패널에서 간단히)
  | { kind: 'detail'; issueNo: number }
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

// 요구사항(08) · 버전 비교(05)에서 R-번호로 넘어온 경우
// versionId: 버전 ID 또는 버전 이름(v1.1)
// source: 요구사항 문장의 원문 위치 · 문장 (이슈가 없어 밑줄이 없을 때 이 위치로 찾음)
interface ReviewLocationState {
  requirement?: string;
  source?: RequirementSource;
  versionId?: string;
}

interface RequirementSource {
  start: number;
  end: number | null;
  text: string;
}

// 두 글의 글자 짝(2글자) 겹침 정도 0~1. 요구사항 문장은 AI가 다듬어 원문과 조금 다를 수 있음
const similarity = (a: string, b: string) => {
  const pairs = (text: string) => {
    const compact = text.replace(/\s+/g, '');
    return Array.from({ length: Math.max(compact.length - 1, 0) }, (_, i) =>
      compact.slice(i, i + 2),
    );
  };
  const left = pairs(a);
  const right = pairs(b);
  if (left.length === 0 || right.length === 0) return 0;
  const rest = [...right];
  const shared = left.filter((pair) => {
    const index = rest.indexOf(pair);
    if (index < 0) return false;
    rest.splice(index, 1);
    return true;
  }).length;
  return (2 * shared) / (left.length + right.length);
};

// 밑줄(R-번호)이 있으면 그 문장. 없으면 원문 위치 범위에 든 문장 중 요구사항 문장과 가장 비슷한 것
const findSentenceId = (
  blocks: ReviewBlock[],
  label: string,
  source: RequirementSource | null,
) => {
  const sentences = blocks.flatMap((block) =>
    block.type === 'paragraph' ? block.sentences : [],
  );
  const labeled = sentences.find(
    (sentence) => sentence.requirementLabel === label,
  );
  if (labeled) return labeled.id;
  if (!source) return null;
  const end = source.end ?? source.start + 1;
  const inRange = sentences.filter(
    (sentence) =>
      sentence.start !== undefined &&
      sentence.start < end &&
      sentence.start + sentence.text.length > source.start,
  );
  const best = inRange.reduce<(typeof inRange)[number] | null>(
    (picked, sentence) =>
      !picked ||
      similarity(sentence.text, source.text) >
        similarity(picked.text, source.text)
        ? sentence
        : picked,
    null,
  );
  return best?.id ?? null;
};

// 요구사항 추가 중 다른 사람이 원문을 고쳤을 때 (REQ-04)
const CONTENT_CHANGED_CODE = 'REQ_409_CONTENT_CHANGED';

// 확인할 새 문장의 원문 위치 (원문에서 못 찾으면 표시 없이 목록에만)
const toCheckMarks = (content: EditorDoc, matchChecks: VersionMatchItem[]) =>
  matchChecks.flatMap((check) => {
    const range = check.newText ? findTextRange(content, check.newText) : null;
    return range
      ? [
          {
            ...range,
            matchId: check.matchId,
            label: check.label,
            isChanged: check.finalChoice !== null,
          },
        ]
      : [];
  });

// 다시 불러온 원문에서 고르던 문장을 찾음. 같은 글 조각 중 원래 자리와 가장 가까운 것,
// 밑줄이 바뀌어 조각이 합쳐졌으면 그 문장을 품은 조각 안의 위치로. 없으면 null
const findSameSentence = (
  blocks: ReviewBlock[],
  sentence: ReviewSentence,
): ReviewSentence | null => {
  const oldStart = sentence.start ?? 0;
  const candidates = blocks
    .flatMap((block) => (block.type === 'paragraph' ? block.sentences : []))
    .flatMap((item) => {
      if (item.start === undefined) return [];
      if (item.text === sentence.text) return [{ item, isExact: true }];
      const index = item.text.indexOf(sentence.text);
      return index >= 0
        ? [
            {
              item: { ...item, text: sentence.text, start: item.start + index },
              isExact: false,
            },
          ]
        : [];
    })
    .sort(
      (a, b) =>
        Number(b.isExact) - Number(a.isExact) ||
        Math.abs((a.item.start ?? 0) - oldStart) -
          Math.abs((b.item.start ?? 0) - oldStart),
    );
  return candidates[0]?.item ?? null;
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
  const addRequirement = useAddRequirement(project?.projectId);
  const undoAddRequirement = useUndoAddRequirement(project?.projectId);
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

  const canCheckVersion = canUploadDocument(viewer);
  const locationState = location.state as ReviewLocationState | null;
  // R-번호로 넘어오면 그 요구사항 문장을 강조 (문장을 고르면 강조를 풂)
  const [focusLabel, setFocusLabel] = useState(
    () => locationState?.requirement ?? null,
  );
  const focusSource = locationState?.source ?? null;
  const scrolledLabelRef = useRef<string | null>(null);
  const [activeCheckId, setActiveCheckId] = useState<number | null>(null);
  const versionsQuery = useVersions(project?.projectId);
  // 새 버전 확인이 남은 버전은 확인할 수 있는 관리자 기획자만 고름 (그 외에는 앞 버전부터 보임)
  const versions: ReviewVersion[] = (versionsQuery.data ?? [])
    .filter((item) => item.selectable || (canCheckVersion && item.latest))
    .map((item) => ({
      id: String(item.versionId),
      label: item.version,
      isLatest: item.latest,
    }));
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
  const serverVersionId = version ? Number(version.id) : null;
  const detailQuery = useVersion(serverVersionId);
  const isAnalyzed = detailQuery.data?.status === 'READY';
  // 분석 결과가 없을 때 오른쪽 패널 안내 (분석 전 · 실패 · 새 버전 확인 · 분석 중)
  const versionStatus = detailQuery.data?.status;
  const pendingPanelText =
    versionStatus === 'EXTRACTED' || versionStatus === 'CHECKING'
      ? {
          title: '아직 AI 분석을 시작하지 않았어요',
          description: '분석을 시작하면 확인할 문제를 보여 드려요.',
        }
      : versionStatus === 'FAILED'
        ? {
            title: 'AI 분석을 마치지 못했어요',
            description: '다시 분석하면 확인할 문제를 보여 드려요.',
          }
        : versionStatus === 'MATCHING'
          ? {
              title: '새 버전을 확인하는 중이에요',
              description: '확인이 끝나면 확인할 문제를 보여 드려요.',
            }
          : {
              title: 'AI 분석이 끝나면 확인할 문제를 보여 드려요',
              description: '분석 중에도 원문은 읽을 수 있어요.',
            };
  // 06b~06e 새 버전 확인 중 (분석 뒤 AI가 확실하지 않은 짝이 남음)
  const isCheckingNewVersion =
    canCheckVersion && detailQuery.data?.status === 'MATCHING';
  const matchesQuery = useVersionMatches(
    isCheckingNewVersion ? serverVersionId : null,
  );
  const matchData = isCheckingNewVersion ? matchesQuery.data : undefined;
  const matchChecks = useMemo(() => matchData?.items ?? [], [matchData]);
  const chooseMatch = useChooseMatch(serverVersionId ?? 0);
  const completeMatches = useCompleteMatches(
    project?.projectId ?? 0,
    serverVersionId ?? 0,
  );
  const acceptAiMatches = useAcceptAiMatches(
    project?.projectId ?? 0,
    serverVersionId ?? 0,
  );
  const [isAcceptAllOpen, setIsAcceptAllOpen] = useState(false);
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
  // 비동기로 다시 불러온 뒤 지금 패널을 보려고 (그 사이 바뀌었을 수 있음)
  const panelViewRef = useRef(panelView);
  useEffect(() => {
    panelViewRef.current = panelView;
  }, [panelView]);
  const [hoveredIssueNo, setHoveredIssueNo] = useState<number | null>(null);
  const [panelWidth, setPanelWidth] = useState(PANEL_MIN_WIDTH + 40);
  const [isPanelCollapsed, setIsPanelCollapsed] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(() => !readGuideHidden());
  // 팀 규칙 재검사로 화면이 잠긴 동안에는 안내 창을 띄우지 않음 (잠금 창 위로 올라오지 않게, 풀리면 띄움)
  const isRuleRecheckLocked = useRuleRecheckStore(
    (state) => state.lock !== null,
  );
  // 원문이 바뀌어 다시 불러오는 중 (끝나면 쓰던 글 그대로 같은 문장에 다시 연결)
  const [isRelinking, setIsRelinking] = useState(false);
  const [overrides, setOverrides] = useState<Record<string, SentenceOverride>>(
    {},
  );
  // TODO: 제안 수는 DOC-10에 없음. 이슈 올리기(ISS-02) 연결 때 서버 값으로
  const [proposalCounts, setProposalCounts] = useState<Record<string, number>>(
    {},
  );

  const isReadOnly = !version?.isLatest;
  const pendingChecks = matchChecks.filter(
    (check) => check.finalChoice === null,
  );
  const activeCheck = matchChecks.find(
    (check) => check.matchId === activeCheckId,
  );
  const projectName = project?.name ?? '';
  const detail = detailQuery.data;
  const checkMarks = useMemo(
    () => (detail ? toCheckMarks(detail.content, matchChecks) : []),
    [detail, matchChecks],
  );
  const serverBlocks = useMemo(
    () =>
      detail
        ? toReviewBlocks(
            projectName,
            detail.content,
            review,
            checkMarks,
            excludedChecksOf(detail),
          )
        : [],
    [projectName, detail, review, checkMarks],
  );
  const documentBlocks = serverBlocks;
  const checkSentenceId = (matchId: number) => {
    const mark = checkMarks.find((item) => item.matchId === matchId);
    if (!mark) return null;
    return (
      serverBlocks
        .flatMap((block) => (block.type === 'paragraph' ? block.sentences : []))
        .find((sentence) => sentence.start === mark.start)?.id ?? null
    );
  };
  const scrollToCheck = (matchId: number) => {
    const sentenceId = checkSentenceId(matchId);
    if (sentenceId) scrollToSentence(sentenceId);
  };

  // 밑줄(요구사항 번호)은 분석 결과가 와야 생기므로 그때 문장을 찾음
  const focusedSentenceId =
    focusLabel && review
      ? findSentenceId(serverBlocks, focusLabel, focusSource)
      : null;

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
  // 문제(밑줄 번호 · 목록)를 고르면 오른쪽 패널에 상세 (04c). 원문은 그 문제의 첫 문장으로
  const selectIssue = (issueNo: number) => {
    setFocusLabel(null);
    setPanelView({ kind: 'detail', issueNo });
    setIsPanelCollapsed(false);
    const sentence = serverBlocks
      .flatMap((block) => (block.type === 'paragraph' ? block.sentences : []))
      .find((item) => item.issueNos?.includes(issueNo));
    if (sentence) scrollToSentence(sentence.id);
  };

  const closeForm = () => {
    setPanelView({ kind: 'list' });
    window.getSelection()?.removeAllRanges();
  };

  // 다른 사람이 원문을 고쳐 추가가 막히면 원문 · 밑줄을 다시 불러와 같은 문장에 쓰던 글을 다시 붙임
  const relinkAfterContentChange = async (
    sentence: ReviewSentence,
    draft: RequirementDraft,
  ) => {
    setIsRelinking(true);
    const [detailResult, reviewResult] = await Promise.all([
      detailQuery.refetch(),
      isAnalyzed ? reviewQuery.refetch() : undefined,
    ]);
    setIsRelinking(false);
    const nextDetail = detailResult.data;
    const nextBlocks = nextDetail
      ? toReviewBlocks(
          projectName,
          nextDetail.content,
          isAnalyzed ? reviewResult?.data : undefined,
          toCheckMarks(nextDetail.content, matchChecks),
          excludedChecksOf(nextDetail),
        )
      : [];
    const found = findSameSentence(nextBlocks, sentence);
    // 그 사이 다른 문장을 골랐거나 닫았으면 건드리지 않음
    const current = panelViewRef.current;
    if (current.kind !== 'form' || current.sentence.id !== sentence.id) return;
    if (found) {
      setPanelView({ kind: 'form', sentence: found, draft });
      return;
    }
    setPanelView({ kind: 'list' });
    window.getSelection()?.removeAllRanges();
    showToast({
      type: 'error',
      message: '고르던 문장이 바뀌어서 찾지 못했어요. 다시 골라 주세요.',
    });
  };

  const handleSubmit = (sentence: ReviewSentence, draft: RequirementDraft) => {
    if (serverVersionId === null || sentence.start === undefined) {
      showToast({
        type: 'error',
        message: '최신 버전 원문에서만 문장을 골라 올릴 수 있어요.',
      });
      return;
    }
    const start = sentence.start;

    // 기획은 고른 문장을 요구사항으로 바로 추가 (REQ-04). 3초 안에 되돌릴 수 있음 (REQ-06)
    if (canAdd) {
      addRequirement.mutate(
        {
          versionId: serverVersionId,
          start,
          end: start + sentence.text.length,
          text: draft.text,
          reason: draft.reason,
          fields: draft.fields,
          // 옛 서버는 원문 번호를 안 줌 → undefined면 요청에서 빠짐
          contentRevision: detail?.contentRevision,
        },
        {
          onSuccess: ({ requirementId, label, undoUntil }) => {
            closeForm();
            setOverrides((prev) => ({
              ...prev,
              [sentence.id]: { text: draft.text, addedLabel: label },
            }));
            showToast({
              message: `${label} 요구사항을 추가했어요`,
              // 되돌릴 수 있는 동안만 (서버 시각과 조금 어긋나도 잠깐은 보이게)
              duration: Math.max(
                1500,
                new Date(undoUntil).getTime() - Date.now(),
              ),
              action: {
                label: '되돌리기',
                onClick: () =>
                  undoAddRequirement.mutate(requirementId, {
                    onSuccess: () => {
                      setOverrides((prev) => {
                        const next = { ...prev };
                        delete next[sentence.id];
                        return next;
                      });
                      setPanelView({ kind: 'form', sentence, draft });
                    },
                    onError: showApiError,
                  }),
              },
            });
          },
          onError: (error) => {
            if (!isApiError(error, CONTENT_CHANGED_CODE)) {
              showApiError(error);
              return;
            }
            showToast({
              type: 'error',
              message: '다른 사람이 기획서를 고쳤어요. 다시 불러올게요',
            });
            void relinkAfterContentChange(sentence, draft);
          },
        },
      );
      return;
    }

    // 기획이 아니면 고른 문장을 바꾸자는 이슈로 올림 (ISS-02, 원문 인용 · 제안 문장)
    // 올리기에 성공했을 때만 패널을 닫음 (실패하면 쓰던 제안을 그대로 둠)
    createIssue.mutate(
      {
        title: `${sentence.requirementLabel ?? '원문'} 문장 수정 제안`,
        issueType: FIELD_ISSUE_TYPE[draft.fields[0] ?? 'POLICY'],
        description: draft.reason,
        quote: {
          versionId: serverVersionId,
          start,
          end: start + sentence.text.length,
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

  // 06e 새 버전 확인 마치기 (DOC-13). 새 버전 기준으로 문제를 다시 찾음 (재검사는 위 배너에서 이어 봄)
  const finishCheck = () => {
    const fromLabel = matchData?.from;
    const toLabel = matchData?.to;
    completeMatches.mutate(undefined, {
      onSuccess: ({ closedIssues, taskUpdateBatchId }) => {
        setActiveCheckId(null);
        showToast({
          message: `새 버전 확인을 마쳤어요. ${toLabel ?? '새 버전'} 기준으로 문제를 다시 찾고 있어요.${
            closedIssues > 0 ? ` 이슈 ${closedIssues}개를 닫았어요.` : ''
          }`,
          action:
            taskUpdateBatchId !== null
              ? {
                  label: '태스크 갱신안 보기',
                  onClick: () => navigate('/tasks/updates'),
                }
              : {
                  label: '버전 비교 보기',
                  onClick: () =>
                    navigate('/documents/compare', {
                      state: {
                        fromId: fromLabel,
                        toId: toLabel,
                        isNewVersionChecked: true,
                      },
                    }),
                },
        });
      },
      onError: showApiError,
    });
  };

  // 남은 항목을 AI 추천대로 한 번에 확인하고 바로 확인을 마침
  const acceptAllChecks = () =>
    acceptAiMatches.mutate(undefined, {
      onSuccess: () => {
        setIsAcceptAllOpen(false);
        finishCheck();
      },
      onError: (error) => {
        setIsAcceptAllOpen(false);
        showApiError(error);
      },
    });

  // 06c 고친 문장인지 새로 생긴 문장인지 고르기 (DOC-12). 다 고르면 바로 확인을 마침
  const handleMatchConfirm = (matchId: number, choice: MatchChoice) =>
    chooseMatch.mutate(
      { matchId, finalChoice: choice },
      {
        onSuccess: ({ nextMatchId, remaining }) => {
          setActiveCheckId(nextMatchId);
          if (nextMatchId !== null) {
            scrollToCheck(nextMatchId);
            return;
          }
          if (remaining === 0) finishCheck();
        },
        onError: showApiError,
      },
    );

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
            onClick={() => navigate(documentUploadPath(project))}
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
      ? issues.find((issue) => issue.no === panelView.issueNo)
      : undefined;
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
      <div className="flex min-w-0 flex-1 flex-col">
        {/* 제목 · 필터는 고정하고 아래 원문만 스크롤 (04c 헤더 고정) */}
        <div className="sticky top-14 z-[5] flex flex-col gap-4 border-b border-frame-line bg-surface px-8 pt-10 pb-4">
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
            {/* 분석 상태는 늘 보임 (완료 · 중 % · 전 · 실패). 띠는 끝나면 사라짐 */}
            {detailQuery.data && (
              <AnalysisStatusChip
                versionStatus={detailQuery.data.status}
                analysisJobId={detailQuery.data.analysisJobId ?? null}
              />
            )}
            <span className="flex-1" />
            {!isReadOnly && !isCheckingNewVersion && canCheckVersion && (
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
              triggerClassName={filterChipClass(typeFilter !== 'ALL')}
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
        </div>

        <div className="flex flex-col gap-6 px-8 pt-5 pb-10">
          {project && serverVersionId !== null && detailQuery.data && (
            <AnalysisBanner
              projectId={project.projectId}
              versionId={serverVersionId}
              versionStatus={detailQuery.data.status}
              analysisJobId={detailQuery.data.analysisJobId ?? null}
              isLatest={detailQuery.data.latest}
              canRun={canUploadDocument(viewer)}
              canCheckVersion={canCheckVersion}
            />
          )}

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
          {matchesQuery.isError && isCheckingNewVersion && (
            <div className="flex items-center gap-3">
              <p role="alert" className="text-[13px] text-danger">
                새 버전 확인 항목을 불러오지 못했어요.{' '}
                {getErrorMessage(matchesQuery.error)}
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => void matchesQuery.refetch()}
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
              matchData && (
                <>
                  <NewVersionBanner
                    fromLabel={matchData.from ?? ''}
                    toLabel={matchData.to}
                    checks={matchChecks}
                    activeId={activeCheckId}
                    isCompleting={
                      completeMatches.isPending || acceptAiMatches.isPending
                    }
                    onSelect={(matchId) => {
                      setActiveCheckId(matchId);
                      setIsPanelCollapsed(false);
                      scrollToCheck(matchId);
                    }}
                    onComplete={finishCheck}
                    onAcceptAll={() => setIsAcceptAllOpen(true)}
                  />
                  <ConfirmDialog
                    isOpen={isAcceptAllOpen}
                    title={`남은 ${matchData.remaining}개를 AI 추천대로 확인할까요?`}
                    description={`확인을 마치면 ${matchData.to} 기준으로 문제를 다시 찾아요. 새로 생긴 문장으로 정해진 요구사항의 열린 이슈는 닫혀요.`}
                    confirmLabel="모두 확인"
                    isConfirmDisabled={
                      acceptAiMatches.isPending || completeMatches.isPending
                    }
                    onConfirm={acceptAllChecks}
                    onCancel={() => setIsAcceptAllOpen(false)}
                  />
                </>
              )
            }
            newVersionCheck={
              isCheckingNewVersion
                ? {
                    activeSentenceId: activeCheck
                      ? checkSentenceId(activeCheck.matchId)
                      : null,
                  }
                : undefined
            }
          />
        </div>
      </div>

      <ReviewSidePanel
        width={panelWidth}
        isCollapsed={isPanelCollapsed}
        collapsedLabel={
          isCheckingNewVersion
            ? `새 버전 확인 ${pendingChecks.length}개`
            : `확인할 문제 ${progress.open}개`
        }
        collapsedStats={
          isCheckingNewVersion
            ? [{ label: '확인', value: pendingChecks.length, tone: 'primary' }]
            : isAnalyzed
              ? [
                  { label: '문제', value: progress.open, tone: 'primary' },
                  // 심각도 높음은 미해결 탭 목록에서만 셀 수 있음
                  ...(statusTab === 'OPEN'
                    ? [
                        {
                          label: '높음',
                          value: issues.filter((issue) => issue.isSevere)
                            .length,
                          tone: 'danger' as const,
                        },
                      ]
                    : []),
                ]
              : []
        }
        onWidthChange={setPanelWidth}
        onCollapsedChange={setIsPanelCollapsed}
      >
        {activeCheck && matchData ? (
          <NewVersionMatchForm
            key={activeCheck.matchId}
            check={activeCheck}
            fromLabel={matchData.from ?? ''}
            toLabel={matchData.to}
            position={{
              index: matchChecks.indexOf(activeCheck) + 1,
              total: matchChecks.length,
            }}
            isSubmitting={chooseMatch.isPending || completeMatches.isPending}
            onConfirm={(choice) =>
              handleMatchConfirm(activeCheck.matchId, choice)
            }
          />
        ) : isCheckingNewVersion ? (
          <div className="flex flex-col gap-3.5 leading-normal">
            <div className={PANEL_TOP_ROW_CLASS}>
              <span className="flex-1" />
              <button
                type="button"
                onClick={() => setIsPanelCollapsed(true)}
                className={PANEL_TOP_LINK_CLASS}
              >
                접기 →
              </button>
            </div>
            <h2 className="text-[15px] font-semibold">확인할 문제</h2>
            <div className="flex flex-col items-center gap-1.5 rounded-xl bg-subtle px-5 py-8 text-center">
              <p className="text-sm font-medium">
                새 버전 확인을 마치면 보여요
              </p>
              <p className="text-xs text-fg-sub">
                {pendingChecks.length > 0
                  ? `원문 위의 새 버전 확인 ${pendingChecks.length}개를 먼저 끝내 주세요.`
                  : '원문 위에서 확인 마치기를 눌러 주세요.'}
              </p>
            </div>
          </div>
        ) : detailIssue ? (
          <IssueDetail
            key={detailIssue.issueId}
            issue={detailIssue}
            position={{
              index:
                visibleIssues.findIndex(
                  (issue) => issue.no === detailIssue.no,
                ) + 1,
              total: visibleIssues.length,
            }}
            isReadOnly={isReadOnly}
            onBack={() => setPanelView({ kind: 'list' })}
            onRequirementSelect={(label) => {
              const sentenceId = findSentenceId(serverBlocks, label, null);
              if (sentenceId) scrollToSentence(sentenceId);
            }}
          />
        ) : panelView.kind === 'form' ? (
          <RequirementForm
            key={panelView.sentence.id}
            mode={canAdd ? 'add' : 'propose'}
            projectId={project?.projectId}
            sentence={panelView.sentence}
            initialDraft={panelView.draft}
            onCancel={() => {
              setPanelView({ kind: 'list' });
              window.getSelection()?.removeAllRanges();
            }}
            onSubmit={(draft) => handleSubmit(panelView.sentence, draft)}
            onRequirementShow={(label) => {
              const sentenceId = findSentenceId(serverBlocks, label, null);
              if (sentenceId) scrollToSentence(sentenceId);
            }}
            isSubmitting={
              addRequirement.isPending || createIssue.isPending || isRelinking
            }
          />
        ) : (
          <div className="flex flex-col gap-3.5">
            <div className={PANEL_TOP_ROW_CLASS}>
              <p className="flex-1 text-xs leading-snug text-fg-muted">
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
              <button
                type="button"
                onClick={() => setIsPanelCollapsed(true)}
                className={PANEL_TOP_LINK_CLASS}
              >
                접기 →
              </button>
            </div>
            <h2 className="text-[15px] leading-normal font-semibold">
              {/* 분석 전엔 0개로 보이지 않게 개수를 뺌 */}
              {isAnalyzed ? `확인할 문제 ${progress.open}개` : '확인할 문제'}
            </h2>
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
            ) : versionStatus === 'ANALYZING' ? (
              // 분석 중: 돌아가는 표시 + 안내
              <AnalyzingPanel />
            ) : (
              // 버전 상태에 맞춘 안내 (위 분석 안내 띠와 같은 기준)
              <div className="flex flex-col items-center gap-1.5 rounded-xl bg-subtle px-5 py-8 text-center leading-normal">
                <p className="text-sm font-medium">{pendingPanelText.title}</p>
                <p className="text-xs text-fg-sub">
                  {pendingPanelText.description}
                </p>
              </div>
            )}
          </div>
        )}
      </ReviewSidePanel>

      <ReviewGuideDialog
        isOpen={isGuideOpen && !isRuleRecheckLocked}
        title={pageTitle}
        showsDimmedGuide={!isAdmin}
        onClose={closeGuide}
        onHide={hideGuide}
      />
    </div>
  );
};

export default DocumentReviewPage;
