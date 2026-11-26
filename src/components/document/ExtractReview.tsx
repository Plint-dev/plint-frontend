import { useEffect, useMemo, useRef, useState } from 'react';

import Button from '@/components/ui/Button';
import NumberBadge from '@/components/ui/NumberBadge';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import PageTop from '@/components/layout/PageTop';
import { cn } from '@/lib/cn';

import type {
  EditorDoc,
  EditorParagraph,
  ExtractionCheckKind,
  ExtractionCheckStatus,
} from '@/features/document/types';

// 옮긴 내용 중 확인이 필요한 곳 (PDF 표 · 2단, 붙여넣은 글의 표). 앞뒤 문단과 같이 보여 줌
export interface ExtractCheck {
  // 추출 확인 항목 번호
  id: number;
  kind: ExtractionCheckKind;
  // 원본 PDF 쪽 (붙여넣은 글 · 모르면 null)
  page: number | null;
  status: ExtractionCheckStatus;
  // 붙여넣은 표를 '키: 값'으로 합치기 전 원래 줄들 (없으면 null)
  originalText: string | null;
  before: string;
  after: string;
  extractedText: string;
}

// AI 분석을 시작할 때 넘기는 확인 결과
export interface ExtractResult {
  confirmedIds: number[];
  // 직접 고친 글 (항목 번호 → 고친 글)
  editedTexts: Record<number, string>;
  // 확인하지 않은 항목이 남았는데 시작
  force: boolean;
  // 붙여넣은 글에서 확인 항목이 아닌 문단까지 고쳤으면 그 문단들을 바꾼 전체 문단 (없으면 그대로)
  editedParagraphs?: EditorParagraph[];
}

// 분석 시작 결과. 서버가 처리 안 한 표가 있다고 막으면(409) 다시 받은 항목 중 그 표 번호들
export type AnalyzeOutcome = { pendingTableIds: number[] } | void;

type ExtractReviewProps = {
  checks: ExtractCheck[];
  isAnalyzing: boolean;
  onReupload: () => void;
  onAnalyze: (result: ExtractResult) => Promise<AnalyzeOutcome>;
} & (
  | {
      mode: 'pdf';
      fileName: string;
      // 원본 PDF 임시 링크 (목업이면 null)
      originalFileUrl: string | null;
    }
  | {
      mode: 'text';
      // 서버가 표 구간을 '키: 값'으로 합쳐 둔 원문 (DOC-04)
      content: EditorDoc;
      // 분석에서 빼기 · 되돌리기는 바로 저장 (DOC-05 EXCLUDE · INCLUDE)
      onExclude: (id: number) => void;
      onInclude: (id: number) => void;
      // 빼기 · 되돌리기를 저장하는 중인 항목
      busyCheckId: number | null;
    }
);

const paragraphText = (paragraph: EditorParagraph) =>
  paragraph.content?.map((node) => node.text).join('') ?? '';

const KIND_LABEL: Record<ExtractionCheckKind, string> = {
  TABLE: '표',
  TWO_COLUMN: '2단',
};

const HEADING_PATTERN = /^\d+\.\s/;

interface CheckBoxProps {
  // 확인할 곳 번호 (1부터)
  no: number;
  label: string;
  // 확인 전에 라벨 뒤에 붙는 안내 (확인하면 '확인함'으로 바뀜)
  pendingNote: string;
  value: string;
  isConfirmed: boolean;
  onChange: (value: string) => void;
  onEditingChange: (isEditing: boolean) => void;
  onConfirm: () => void;
  onReopen: () => void;
  // 붙여넣은 표만: 원래대로(합치기 전 줄로) · 분석에서 빼기
  onRestore?: () => void;
  onExclude?: () => void;
  isBusy?: boolean;
}

// 확인할 곳 앞뒤 문단 (참고용). 이어지는 내용이 잘린 것처럼 보이지 않게 표시를 붙이고 흐리게
const ContextParagraph = ({ label, text }: { label: string; text: string }) => (
  <div className="flex flex-col gap-0.5 text-fg-sub">
    <p className="text-xs text-fg-muted">{label}</p>
    <p className="whitespace-pre-line">{text}</p>
  </div>
);

// 옮긴 내용 안의 확인할 곳. 확인 전엔 노란 상자, 확인하면 '확인함'
const CheckBox = ({
  no,
  label,
  pendingNote,
  value,
  isConfirmed,
  onChange,
  onEditingChange,
  onConfirm,
  onReopen,
  onRestore,
  onExclude,
  isBusy = false,
}: CheckBoxProps) => {
  return (
    <div
      className={cn(
        'flex w-full items-center gap-3 rounded-lg border px-3 py-2.5',
        isConfirmed
          ? 'border-transparent bg-surface'
          : 'border-warning-line bg-warning-soft',
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-1.5 leading-normal">
        <p
          className={cn(
            'text-xs font-medium',
            isConfirmed ? 'text-success' : 'text-warning',
          )}
        >
          <NumberBadge
            no={no}
            tone={isConfirmed ? 'success' : 'warning'}
            className="mr-1"
          />
          {label} · {isConfirmed ? '확인함' : pendingNote}
        </p>
        <textarea
          aria-label={`${no}번 ${label} 인식한 내용`}
          value={value}
          // 줄마다 60자 넘으면 한 줄 더 (표는 행마다 한 줄)
          rows={value
            .split('\n')
            .reduce(
              (count, line) => count + Math.max(1, Math.ceil(line.length / 60)),
              0,
            )}
          onChange={(event) => onChange(event.target.value)}
          onFocus={() => onEditingChange(true)}
          onBlur={() => onEditingChange(false)}
          // 확인 전엔 입력칸 모양으로 고칠 수 있음을 보여주고, 확인하면 잠금 (다시 고치기로 풀림)
          readOnly={isConfirmed}
          className={cn(
            'w-full resize-none rounded-md border text-sm outline-none',
            isConfirmed
              ? 'border-transparent bg-transparent'
              : 'cursor-text border-warning-line bg-surface px-2.5 py-1.5 hover:border-warning focus:border-primary focus:ring-[0.5px] focus:ring-primary',
          )}
        />
      </div>
      {isConfirmed ? (
        <Button
          variant="text"
          size="xs"
          className="self-start text-xs"
          onClick={onReopen}
        >
          다시 고치기
        </Button>
      ) : (
        <div className="flex shrink-0 flex-col items-stretch gap-1.5 self-start">
          <Button
            variant="outline"
            size="sm"
            className="border-transparent px-3"
            onClick={onConfirm}
          >
            확인 완료
          </Button>
          {onRestore && (
            <Button variant="text" size="xs" onClick={onRestore}>
              원래대로
            </Button>
          )}
          {onExclude && (
            <Button
              variant="text"
              size="xs"
              className="text-fg-sub"
              isLoading={isBusy}
              onClick={onExclude}
            >
              분석에서 빼기
            </Button>
          )}
        </div>
      )}
    </div>
  );
};

interface EditableParagraphProps {
  original: string;
  // 고친 글 (없으면 원래 글)
  edited: string | undefined;
  isEditing: boolean;
  onStart: () => void;
  onCommit: (value: string) => void;
  onRevert: () => void;
}

const paragraphClass = (text: string) =>
  cn(HEADING_PATTERN.test(text) && 'text-[15px] font-semibold');

// 붙여넣은 글의 일반 문단: 누르면 그 자리에서 고침 (엔터로 문단 나누기, 다 지우면 문단 지움). 고친 문단은 옅게 '고침'
const EditableParagraph = ({
  original,
  edited,
  isEditing,
  onStart,
  onCommit,
  onRevert,
}: EditableParagraphProps) => {
  const value = edited ?? original;
  const [draft, setDraft] = useState(value);

  if (isEditing) {
    return (
      <textarea
        aria-label="문단 고치기"
        // 누른 문단을 바로 고치게
        autoFocus
        value={draft}
        rows={Math.max(1, draft.split('\n').length)}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => onCommit(draft)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setDraft(value);
            onCommit(value);
          }
        }}
        className="w-full resize-none rounded-md border border-primary bg-surface px-2.5 py-1.5 text-sm leading-normal outline-none"
      />
    );
  }

  const lines = value
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean);
  const isChanged = edited !== undefined;

  return (
    <div className="group relative -mx-2 flex flex-col gap-3 rounded-md px-2 py-0.5 hover:bg-surface">
      <button
        type="button"
        onClick={() => {
          setDraft(value);
          onStart();
        }}
        className="flex cursor-text flex-col gap-3 text-left"
      >
        {lines.length > 0 ? (
          lines.map((line, index) => (
            <span key={index} className={paragraphClass(line)}>
              {line}
            </span>
          ))
        ) : (
          <span className="text-fg-muted line-through">{original}</span>
        )}
      </button>
      {isChanged && (
        <p className="flex items-center gap-2 text-[11px] text-fg-muted">
          {lines.length > 0 ? '고침' : '지운 문단'}
          <button
            type="button"
            onClick={onRevert}
            className="cursor-pointer text-primary hover:underline"
          >
            되돌리기
          </button>
        </p>
      )}
    </div>
  );
};

// 분석에서 뺀 구간: 흐리게 + 되돌리기 (원문에는 남음)
const ExcludedBox = ({
  no,
  label,
  value,
  isBusy,
  onInclude,
}: {
  no: number;
  label: string;
  value: string;
  isBusy: boolean;
  onInclude: () => void;
}) => (
  <div className="flex w-full items-start gap-3 rounded-lg border border-dashed border-line px-3 py-2.5">
    <div className="flex min-w-0 flex-1 flex-col gap-1.5 leading-normal">
      <p className="text-xs font-medium text-fg-sub">
        <NumberBadge no={no} tone="muted" className="mr-1" />
        {label} · 분석에서 뺐어요
      </p>
      <p className="text-sm whitespace-pre-wrap text-fg-muted opacity-60">
        {value}
      </p>
    </div>
    <Button
      variant="text"
      size="xs"
      className="text-xs"
      isLoading={isBusy}
      onClick={onInclude}
    >
      되돌리기
    </Button>
  </div>
);

// 03e 추출 결과 확인 · 03f 붙여넣은 내용 · 03g 다시 올리기 확인 창
const ExtractReview = (props: ExtractReviewProps) => {
  const { mode, checks, isAnalyzing, onReupload, onAnalyze } = props;
  const [currentIndex, setCurrentIndex] = useState(0);
  // 서버에서 이미 확인 · 고친 항목은 확인한 것으로 시작 (다시 들어와도 그대로)
  const [confirmedIds, setConfirmedIds] = useState<number[]>(() =>
    checks
      .filter(
        (check) => check.status === 'CONFIRMED' || check.status === 'EDITED',
      )
      .map((check) => check.id),
  );
  const [editedTexts, setEditedTexts] = useState<Record<number, string>>({});
  const [isEditing, setIsEditing] = useState(false);
  // 확인 항목이 아닌 문단을 직접 고친 글: 원래 문단 순번 → 고친 글 (줄마다 문단, 빈 글이면 지움)
  const [paragraphEdits, setParagraphEdits] = useState<Record<number, string>>(
    {},
  );
  const [editingParagraph, setEditingParagraph] = useState<number | null>(null);
  const [isReuploadOpen, setIsReuploadOpen] = useState(false);
  const [isUncheckedOpen, setIsUncheckedOpen] = useState(false);
  const checkRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const total = checks.length;
  // 확인 항목 번호 → 순서 (붙여넣은 글은 원문 문단에 걸린 번호로 상자를 찾음)
  const orderById = useMemo(
    () => new Map(checks.map((check, index) => [check.id, index])),
    [checks],
  );
  const currentCheck = checks[currentIndex];
  // 분석에서 뺀 항목은 확인할 곳에서 빠짐
  const isExcluded = (id: number) =>
    checks.find((check) => check.id === id)?.status === 'EXCLUDED';
  const excludedCount = checks.filter(
    (check) => check.status === 'EXCLUDED',
  ).length;
  const confirmedCount = checks.filter(
    (check) => check.status !== 'EXCLUDED' && confirmedIds.includes(check.id),
  ).length;
  const uncheckedCount = total - excludedCount - confirmedCount;
  const doneCount = confirmedCount + excludedCount;

  const getOriginalText = (id: number) =>
    checks.find((check) => check.id === id)?.extractedText ?? '';
  const getText = (id: number) => editedTexts[id] ?? getOriginalText(id);
  // 직접 고친 항목 (다 지운 글은 고치지 않은 것으로 봄, 저장 규칙과 같음)
  const isEdited = (id: number) =>
    editedTexts[id] !== undefined &&
    editedTexts[id].trim() !== '' &&
    editedTexts[id] !== getOriginalText(id);
  // 표는 꼭 처리해야 분석 가능: 확인 완료 · 원래대로 · 고치기 · 분석에서 빼기 중 하나
  const pendingTables = checks.filter(
    (check) =>
      check.kind === 'TABLE' &&
      check.status !== 'EXCLUDED' &&
      !confirmedIds.includes(check.id) &&
      !isEdited(check.id),
  );
  // 표가 아닌 항목(2단)만 확인하지 않고 분석할 수 있음
  const uncheckedOthers = checks.filter(
    (check) =>
      check.kind !== 'TABLE' &&
      check.status !== 'EXCLUDED' &&
      !confirmedIds.includes(check.id),
  ).length;
  // 고친 곳: 직접 고쳤거나 확인함 처리한 항목
  const changedCount =
    checks.filter(
      (check) =>
        confirmedIds.includes(check.id) ||
        (editedTexts[check.id] !== undefined &&
          editedTexts[check.id] !== getOriginalText(check.id)),
    ).length + Object.keys(paragraphEdits).length;

  // 고친 문단을 줄마다 문단으로 바꾼 전체 문단. 확인 항목 문단(attrs.extractionCheck)은 그대로 둠
  const editedParagraphs =
    props.mode === 'text' && Object.keys(paragraphEdits).length > 0
      ? props.content.content.flatMap((paragraph, index): EditorParagraph[] =>
          paragraphEdits[index] === undefined
            ? [paragraph]
            : paragraphEdits[index]
                .split('\n')
                .map((line) => line.trim())
                .filter(Boolean)
                .map((line) => ({
                  type: 'paragraph',
                  content: [{ type: 'text', text: line }],
                })),
        )
      : undefined;
  // 문단 고치기 끝: 원래와 같으면 고친 것 없음으로
  const commitParagraph = (index: number, value: string, original: string) => {
    setEditingParagraph(null);
    setIsEditing(false);
    setParagraphEdits((prev) => {
      const next = { ...prev };
      if (value.trim() === original.trim()) delete next[index];
      else next[index] = value;
      return next;
    });
  };
  const revertParagraph = (index: number) =>
    setParagraphEdits((prev) => {
      const next = { ...prev };
      delete next[index];
      return next;
    });

  // 붙여넣은 글은 한 화면에 다 보이므로 확인 항목으로 스크롤
  useEffect(() => {
    if (mode !== 'text' || !currentCheck) return;
    checkRefs.current[currentCheck.id]?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  }, [mode, currentCheck]);

  // 확인할 항목으로 이동 (PDF는 그 항목을 보여 주고, 붙여넣은 글은 스크롤) 뒤 입력칸에 포커스
  const goToCheck = (id: number) => {
    const order = orderById.get(id);
    if (order === undefined) return;
    setCurrentIndex(order);
    requestAnimationFrame(() => {
      const box = checkRefs.current[id];
      box?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      box?.querySelector('textarea')?.focus({ preventScroll: true });
    });
  };
  // 처리 안 한 첫 표로
  const goToPendingTable = () => {
    if (pendingTables[0]) goToCheck(pendingTables[0].id);
  };

  const confirm = (id: number) =>
    setConfirmedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  // 확인 완료를 누르면 다음으로 처리 안 한 항목으로 (뒤에 없으면 앞쪽에서, 다 했으면 그대로)
  const confirmAndNext = (id: number) => {
    confirm(id);
    const isOpen = (check: (typeof checks)[number]) =>
      check.id !== id &&
      !confirmedIds.includes(check.id) &&
      !isExcluded(check.id);
    const next =
      checks.slice(currentIndex + 1).find(isOpen) ??
      checks.slice(0, currentIndex).find(isOpen);
    if (!next) return;
    // PDF는 원본 · 옮긴 내용이 위에서부터 다시 보이게 맨 위로 (넘기기 · 안내가 보이게)
    if (props.mode === 'pdf') {
      const order = orderById.get(next.id);
      if (order !== undefined) setCurrentIndex(order);
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    goToCheck(next.id);
  };
  const reopen = (id: number) =>
    setConfirmedIds((prev) => prev.filter((confirmedId) => confirmedId !== id));
  const edit = (id: number, value: string) =>
    setEditedTexts((prev) => ({ ...prev, [id]: value }));
  // 원래대로: 서버가 합치기 전 줄로 되돌려 고친 것으로 저장(분석 시작 때 DOC-05 EDIT)하고 확인함
  const restore = (id: number) => {
    const original = checks.find((check) => check.id === id)?.originalText;
    if (!original) return;
    edit(id, original);
    confirm(id);
  };

  const renderCheckBox = (
    id: number,
    index: number,
    label: string,
    pendingNote: string,
  ) => {
    if (props.mode === 'text' && isExcluded(id)) {
      return (
        <ExcludedBox
          no={index + 1}
          label={label}
          value={getOriginalText(id)}
          isBusy={props.busyCheckId === id}
          onInclude={() => props.onInclude(id)}
        />
      );
    }
    const original = checks.find((check) => check.id === id)?.originalText;
    return (
      <CheckBox
        no={index + 1}
        label={label}
        pendingNote={pendingNote}
        value={getText(id)}
        isConfirmed={confirmedIds.includes(id)}
        onChange={(value) => edit(id, value)}
        onEditingChange={setIsEditing}
        onConfirm={() => confirmAndNext(id)}
        onReopen={() => reopen(id)}
        onRestore={
          props.mode === 'text' && original && original !== getText(id)
            ? () => restore(id)
            : undefined
        }
        // 고치던 입력칸이 흐린 상자로 바뀌면 blur가 오지 않아 '고치는 중'을 직접 풂
        onExclude={
          props.mode === 'text'
            ? () => {
                setIsEditing(false);
                props.onExclude(id);
              }
            : undefined
        }
        isBusy={props.mode === 'text' && props.busyCheckId === id}
      />
    );
  };

  const handleReupload = () => {
    if (changedCount > 0) {
      setIsReuploadOpen(true);
      return;
    }
    onReupload();
  };

  // 고친 글은 원래 글과 다를 때만 넘김. 뺀 항목은 서버에 이미 저장됨
  const analyze = async () => {
    const outcome = await onAnalyze({
      confirmedIds: confirmedIds.filter((id) => !isExcluded(id)),
      editedTexts: Object.fromEntries(
        Object.entries(editedTexts).filter(
          ([id, value]) => value !== getOriginalText(Number(id)),
        ),
      ),
      // 표는 force로도 넘길 수 없음 (서버도 409). 남은 건 2단 같은 항목뿐
      force: uncheckedOthers > 0,
      editedParagraphs,
    });
    // 화면의 항목은 다시 받기 전 값이라 서버가 알려 준 번호로 이동
    if (outcome && outcome.pendingTableIds.length > 0) {
      const { pendingTableIds } = outcome;
      // 서버 기준으로 아직 처리 안 한 표는 화면에서도 확인 전으로 (안내 · 버튼 막기가 다시 걸림)
      setConfirmedIds((prev) =>
        prev.filter((id) => !pendingTableIds.includes(id)),
      );
      goToCheck(pendingTableIds[0]);
    }
  };

  const handleAnalyze = () => {
    if (pendingTables.length > 0) {
      goToPendingTable();
      return;
    }
    // '확인하지 않고 분석할까요?'는 표가 아닌 항목만 남았을 때
    if (uncheckedOthers > 0) {
      setIsUncheckedOpen(true);
      return;
    }
    void analyze();
  };

  const kindText =
    mode === 'pdf'
      ? 'PDF에서 글자를 인식할 때 표와 2단으로 나뉜 부분은 순서가 바뀔 수 있어요.'
      : '붙여넣은 글에서 표로 보이는 구간을 키: 값으로 합쳤어요.';
  const guide =
    doneCount === 0
      ? `${kindText} 확인이 필요한 곳이 ${total}군데 있어요.`
      : uncheckedCount > 0
        ? `확인이 필요한 곳이 ${uncheckedCount}군데 남았어요. ${total}군데 중 ${doneCount}군데를 확인했어요.`
        : `확인이 필요한 곳을 모두 확인했어요.`;

  return (
    <div className="flex flex-col gap-5">
      <PageTop>
        <div className="flex flex-col gap-0.5 leading-normal">
          <h1 className="text-[26px] font-semibold tracking-[-0.02em]">
            {mode === 'pdf'
              ? 'PDF에서 인식한 내용을 확인해 주세요'
              : '붙여넣은 내용을 확인해 주세요'}
          </h1>
          <p className="text-[13px] text-fg-sub">
            {mode === 'pdf'
              ? '아직 AI 분석 전이에요. 원본과 같게 인식됐는지만 보면 돼요.'
              : '아직 AI 분석 전이에요. 표로 보이는 곳을 확인하고, 다른 문단도 눌러서 고칠 수 있어요.'}
          </p>
        </div>
      </PageTop>

      <p
        role="status"
        className="border-l-2 border-warning px-4 py-1 text-[13px] leading-normal font-medium"
      >
        {guide}
      </p>

      {/* 원본 · 인식한 내용은 화면 높이에 맞춘 같은 높이 (TC-7). 인식한 내용이 길면 칸 안에서 스크롤 */}
      {props.mode === 'pdf' && currentCheck && 'kind' in currentCheck ? (
        <div className="flex h-[min(720px,calc(100vh-360px))] min-h-[420px] items-stretch">
          <section
            aria-label="원본 PDF"
            className="flex min-h-0 min-w-0 flex-1 flex-col gap-2"
          >
            <div className="flex items-center gap-2 text-xs text-fg-sub">
              <p className="text-[13px] leading-normal font-medium text-fg">
                원본 PDF
              </p>
              <p className="min-w-0 flex-1 truncate">{props.fileName}</p>
              {/* 쪽 번호는 PDF 뷰어에 보여서 그 자리에 새 창 링크 */}
              {props.originalFileUrl && (
                <a
                  href={`${props.originalFileUrl}#page=${currentCheck.page ?? 1}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 text-[13px] leading-normal font-medium text-fg-sub hover:text-fg"
                >
                  새 창에서 열기 ↗
                </a>
              )}
            </div>
            {/* 원본 PDF의 해당 쪽을 바로 띄움 (TC-6). 서버가 이 화면에서만 파일 링크를 띄울 수 있게 허용 */}
            {props.originalFileUrl ? (
              <div className="flex min-h-0 flex-1 flex-col gap-2">
                <iframe
                  // 쪽이 바뀌면 그 쪽으로 다시 엶
                  key={currentCheck.page ?? 1}
                  title={`원본 PDF ${currentCheck.page ?? 1}쪽`}
                  src={`${props.originalFileUrl}#page=${currentCheck.page ?? 1}&navpanes=0&view=FitH`}
                  className="min-h-0 w-full flex-1 rounded-xl border border-line bg-subtle"
                />
              </div>
            ) : (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 rounded-xl bg-subtle p-5 text-center">
                <p className="text-[13px] leading-normal text-fg-sub">
                  원본 PDF{' '}
                  {currentCheck.page !== null && `${currentCheck.page}쪽의 `}
                  {KIND_LABEL[currentCheck.kind]} 부분과 인식한 내용을 비교해
                  주세요
                </p>
              </div>
            )}
          </section>

          <div
            aria-hidden="true"
            className="flex w-14 shrink-0 items-center justify-center text-2xl text-border-strong"
          >
            →
          </div>

          <section
            aria-label="인식한 내용"
            className="flex min-h-0 min-w-0 flex-1 flex-col gap-2"
          >
            <div className="flex items-center leading-normal">
              <p className="flex-1 text-[13px] font-medium">인식한 내용</p>
              <p className="text-xs text-fg-sub">
                틀린 곳이 있으면 고쳐 주세요
              </p>
            </div>
            <div className="flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto overscroll-contain rounded-xl bg-subtle p-7 text-sm leading-normal">
              {/* 앞뒤 문단은 확인할 곳의 위치를 알려 주는 참고용 (흐리게, 표시를 붙임) */}
              {currentCheck.before && (
                <ContextParagraph label="앞 문단" text={currentCheck.before} />
              )}
              <div
                ref={(element) => {
                  checkRefs.current[currentCheck.id] = element;
                }}
              >
                {renderCheckBox(
                  currentCheck.id,
                  currentIndex,
                  KIND_LABEL[currentCheck.kind],
                  '순서 확인 필요',
                )}
              </div>
              {currentCheck.after && (
                <ContextParagraph label="뒤 문단" text={currentCheck.after} />
              )}
            </div>
          </section>
        </div>
      ) : (
        props.mode === 'text' && (
          <section
            aria-label="붙여넣은 내용"
            className="flex h-[360px] flex-col gap-2"
          >
            <div className="flex items-center leading-normal">
              <p className="flex-1 text-[13px] font-medium">붙여넣은 내용</p>
              <p className="text-xs text-fg-sub">
                문단을 누르면 바로 고칠 수 있어요
              </p>
            </div>
            <div className="flex flex-1 flex-col gap-3 overflow-y-auto rounded-xl bg-subtle p-7 text-sm leading-normal">
              {props.content.content.map((paragraph, paragraphIndex) => {
                const checkId = paragraph.attrs?.extractionCheck;
                const order =
                  checkId === undefined ? undefined : orderById.get(checkId);
                if (checkId !== undefined && order !== undefined) {
                  // 같은 항목이 여러 문단에 걸리면 첫 문단 자리에 상자 하나
                  const previous = props.content.content[paragraphIndex - 1];
                  if (previous?.attrs?.extractionCheck === checkId) return null;
                  return (
                    <div
                      key={`check-${checkId}`}
                      ref={(element) => {
                        checkRefs.current[checkId] = element;
                      }}
                    >
                      {renderCheckBox(
                        checkId,
                        order,
                        '표',
                        '표로 보이는 구간이에요. 키: 값으로 합쳤어요',
                      )}
                    </div>
                  );
                }
                const line = paragraphText(paragraph);
                if (!line.trim()) return null;
                return (
                  <EditableParagraph
                    // 같은 문장이 여러 문단에 있을 수 있어 문단 번호를 key로
                    key={paragraphIndex}
                    original={line}
                    edited={paragraphEdits[paragraphIndex]}
                    isEditing={editingParagraph === paragraphIndex}
                    onStart={() => {
                      setEditingParagraph(paragraphIndex);
                      setIsEditing(true);
                    }}
                    onCommit={(value) =>
                      commitParagraph(paragraphIndex, value, line)
                    }
                    onRevert={() => revertParagraph(paragraphIndex)}
                  />
                );
              })}
            </div>
          </section>
        )
      )}

      {/* 표는 처리해야 분석할 수 있음. 누르면 처리 안 한 첫 표로 */}
      {pendingTables.length > 0 && (
        <div className="-mb-3 flex justify-end">
          <button
            type="button"
            onClick={goToPendingTable}
            className="cursor-pointer text-[13px] leading-normal font-medium text-warning hover:underline"
          >
            표로 보이는 구간 {pendingTables.length}곳을 확인해 주세요 ›
          </button>
        </div>
      )}
      <div className="relative flex min-h-14 items-center justify-end gap-2">
        {total > 0 && (
          <div className="absolute top-1/2 left-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 leading-normal">
            <p className="text-xs text-fg-sub">확인 항목</p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                aria-label="이전 확인할 곳"
                className="flex h-8 w-6 cursor-pointer items-center justify-center pb-1.5 text-xl font-medium disabled:cursor-not-allowed disabled:text-fg-disabled"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((index) => index - 1)}
              >
                ‹
              </button>
              <p className="text-[13px] font-medium">
                {currentIndex + 1} / {total}
              </p>
              <button
                type="button"
                aria-label="다음 확인할 곳"
                className="flex h-8 w-6 cursor-pointer items-center justify-center pb-1.5 text-xl font-medium disabled:cursor-not-allowed disabled:text-fg-disabled"
                disabled={currentIndex === total - 1}
                onClick={() => setCurrentIndex((index) => index + 1)}
              >
                ›
              </button>
            </div>
          </div>
        )}
        <Button
          variant="secondary"
          size="lg"
          disabled={isAnalyzing}
          onClick={handleReupload}
        >
          {mode === 'pdf' ? '파일 다시 올리기' : '텍스트 다시 붙여넣기'}
        </Button>
        <Button
          size="lg"
          isLoading={isAnalyzing}
          // 고치는 중이거나 처리 안 한 표가 있으면 분석을 시작하지 않음
          disabled={isEditing || pendingTables.length > 0}
          onClick={handleAnalyze}
        >
          AI 분석 시작
        </Button>
      </div>

      <ConfirmDialog
        isOpen={isReuploadOpen}
        title={
          mode === 'pdf' ? '새 파일로 바꿀까요?' : '텍스트를 다시 붙여넣을까요?'
        }
        description={
          mode === 'pdf'
            ? `고친 내용 ${changedCount}군데가 사라져요. 새 파일은 처음부터 다시 확인해요.`
            : '수정한 내용이 초기화됩니다.'
        }
        confirmLabel={mode === 'pdf' ? '새 파일 고르기' : '다시 붙여넣기'}
        onConfirm={() => {
          setIsReuploadOpen(false);
          onReupload();
        }}
        onCancel={() => setIsReuploadOpen(false)}
      />
      <ConfirmDialog
        isOpen={isUncheckedOpen}
        title="확인하지 않고 분석할까요?"
        description={`확인하지 않은 항목이 ${uncheckedOthers}개 있습니다. 계속 진행하시겠습니까?`}
        confirmLabel="AI 분석 시작"
        onConfirm={() => {
          setIsUncheckedOpen(false);
          void analyze();
        }}
        onCancel={() => setIsUncheckedOpen(false)}
      />
    </div>
  );
};

export default ExtractReview;
