import { useEffect, useMemo, useRef, useState } from 'react';

import Button from '@/components/ui/Button';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { cn } from '@/lib/cn';

import type { ExtractCheck, ExtractCheckKind } from '@/mocks/document';

// 붙여넣은 글에서 표가 줄글로 풀린 것 같은 줄
export interface TextCheck {
  id: number;
  lineIndex: number;
  text: string;
}

type ExtractReviewProps = {
  isAnalyzing: boolean;
  onReupload: () => void;
  onAnalyze: () => void;
} & (
  | {
      mode: 'pdf';
      fileName: string;
      pageCount: number;
      checks: ExtractCheck[];
    }
  | { mode: 'text'; text: string; checks: TextCheck[] }
);

const KIND_LABEL: Record<ExtractCheckKind, string> = {
  TABLE: '표',
  TWO_COLUMN: '2단',
};

const circled = (index: number) => String.fromCharCode(0x2460 + index);

const HEADING_PATTERN = /^\d+\.\s/;

interface CheckBoxProps {
  label: string;
  // 확인 전에 라벨 뒤에 붙는 안내 (확인하면 '확인함'으로 바뀜)
  pendingNote: string;
  value: string;
  isConfirmed: boolean;
  onChange: (value: string) => void;
  onEditingChange: (isEditing: boolean) => void;
  onConfirm: () => void;
  onReopen: () => void;
}

// 옮긴 내용 안의 확인할 곳. 확인 전엔 노란 상자, 확인하면 '확인함'
const CheckBox = ({
  label,
  pendingNote,
  value,
  isConfirmed,
  onChange,
  onEditingChange,
  onConfirm,
  onReopen,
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
          {label} · {isConfirmed ? '확인함' : pendingNote}
        </p>
        <textarea
          aria-label={`${label} 옮긴 내용`}
          value={value}
          rows={Math.max(1, Math.ceil(value.length / 60))}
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
        <Button
          variant="outline"
          size="sm"
          className="border-transparent px-3"
          onClick={onConfirm}
        >
          확인 완료
        </Button>
      )}
    </div>
  );
};

// 03e 추출 결과 확인 · 03f 붙여넣은 내용 · 03g 다시 올리기 확인 창
const ExtractReview = (props: ExtractReviewProps) => {
  const { mode, checks, isAnalyzing, onReupload, onAnalyze } = props;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [confirmedIds, setConfirmedIds] = useState<number[]>([]);
  const [editedTexts, setEditedTexts] = useState<Record<number, string>>({});
  const [isEditing, setIsEditing] = useState(false);
  const [isReuploadOpen, setIsReuploadOpen] = useState(false);
  const [isUncheckedOpen, setIsUncheckedOpen] = useState(false);
  const checkRefs = useRef<Record<number, HTMLDivElement | null>>({});

  const total = checks.length;
  // 붙여넣은 글: 줄 번호 → 확인 항목 순서. 줄마다 목록을 다시 뒤지지 않도록 한 번만 만듦
  const checkIndexByLine = useMemo(
    () =>
      new Map(
        props.mode === 'text'
          ? props.checks.map((check, index) => [check.lineIndex, index])
          : [],
      ),
    [props.mode, props.checks],
  );
  const currentCheck = checks[currentIndex];
  const confirmedCount = confirmedIds.length;
  const uncheckedCount = total - confirmedCount;

  const getOriginalText = (id: number) => {
    if (props.mode === 'pdf') {
      return props.checks.find((check) => check.id === id)?.extractedText ?? '';
    }
    return props.checks.find((check) => check.id === id)?.text ?? '';
  };
  const getText = (id: number) => editedTexts[id] ?? getOriginalText(id);
  // 고친 곳: 직접 고쳤거나 확인함 처리한 항목
  const changedCount = checks.filter(
    (check) =>
      confirmedIds.includes(check.id) ||
      (editedTexts[check.id] !== undefined &&
        editedTexts[check.id] !== getOriginalText(check.id)),
  ).length;

  // 붙여넣은 글은 한 화면에 다 보이므로 확인 항목으로 스크롤
  useEffect(() => {
    if (mode !== 'text' || !currentCheck) return;
    checkRefs.current[currentCheck.id]?.scrollIntoView({
      behavior: 'smooth',
      block: 'center',
    });
  }, [mode, currentCheck]);

  const confirm = (id: number) =>
    setConfirmedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
  const reopen = (id: number) =>
    setConfirmedIds((prev) => prev.filter((confirmedId) => confirmedId !== id));
  const edit = (id: number, value: string) =>
    setEditedTexts((prev) => ({ ...prev, [id]: value }));

  const renderCheckBox = (
    id: number,
    index: number,
    label: string,
    pendingNote: string,
  ) => (
    <CheckBox
      label={`${circled(index)} ${label}`}
      pendingNote={pendingNote}
      value={getText(id)}
      isConfirmed={confirmedIds.includes(id)}
      onChange={(value) => edit(id, value)}
      onEditingChange={setIsEditing}
      onConfirm={() => confirm(id)}
      onReopen={() => reopen(id)}
    />
  );

  const handleReupload = () => {
    if (changedCount > 0) {
      setIsReuploadOpen(true);
      return;
    }
    onReupload();
  };

  const handleAnalyze = () => {
    if (uncheckedCount > 0) {
      setIsUncheckedOpen(true);
      return;
    }
    onAnalyze();
  };

  const kindText =
    mode === 'pdf'
      ? 'PDF에서 글자를 옮길 때 표와 2단으로 나뉜 부분은 순서가 바뀔 수 있어요.'
      : '붙여넣을 때 표가 줄글로 풀린 것 같은 곳이 있어요.';
  const guide =
    confirmedCount === 0
      ? `${kindText} 확인이 필요한 곳이 ${total}군데 있어요.`
      : uncheckedCount > 0
        ? `확인이 필요한 곳이 ${uncheckedCount}군데 남았어요. ${total}군데 중 ${confirmedCount}군데를 확인했어요.`
        : `확인이 필요한 곳을 모두 확인했어요.`;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-0.5 leading-normal">
        <h1 className="text-[26px] font-semibold tracking-[-0.02em]">
          {mode === 'pdf'
            ? 'PDF에서 옮긴 내용을 확인해 주세요'
            : '붙여넣은 내용을 확인해 주세요'}
        </h1>
        <p className="text-[13px] text-fg-sub">
          {mode === 'pdf'
            ? '아직 AI 분석 전이에요. 원본과 같게 옮겨졌는지만 보면 돼요.'
            : '아직 AI 분석 전이에요. 표가 줄글로 풀린 것 같은 곳만 보면 돼요.'}
        </p>
      </div>

      <p
        role="status"
        className="border-l-2 border-warning px-4 py-1 text-[13px] leading-normal font-medium"
      >
        {guide}
      </p>

      {props.mode === 'pdf' && currentCheck && 'kind' in currentCheck ? (
        <div className="flex min-h-[360px] items-stretch">
          <section
            aria-label="원본 PDF"
            className="flex min-w-0 flex-1 flex-col gap-2"
          >
            <div className="flex items-center gap-2 text-xs text-fg-sub">
              <p className="text-[13px] leading-normal font-medium text-fg">
                원본 PDF
              </p>
              <p className="min-w-0 flex-1 truncate">{props.fileName}</p>
              <p className="leading-normal">
                {currentCheck.page} / {props.pageCount}쪽
              </p>
            </div>
            <div className="flex flex-1 rounded-xl bg-subtle p-5">
              <div className="flex flex-1 flex-col gap-3 rounded border border-line bg-surface p-7 text-[13px] leading-normal">
                <p className="text-[15px] font-semibold">
                  {currentCheck.heading}
                </p>
                <p>{currentCheck.before}</p>
                <div className="flex flex-col gap-1.5 rounded-lg border border-warning-line bg-warning-soft px-3 py-2.5">
                  <p className="text-xs font-medium text-warning">
                    {circled(currentIndex)} {KIND_LABEL[currentCheck.kind]}
                  </p>
                  {currentCheck.table && (
                    <table className="border-collapse text-xs">
                      <tbody>
                        {currentCheck.table.map((row, rowIndex) => (
                          <tr key={row.join()}>
                            {row.map((cell, cellIndex) => (
                              <td
                                key={`${rowIndex}-${cellIndex}`}
                                className={cn(
                                  'h-[30px] w-24 border border-border-strong bg-surface px-2',
                                  (rowIndex === 0 || cellIndex === 0) &&
                                    'font-medium',
                                )}
                              >
                                {cell}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                  {currentCheck.columns && (
                    <div className="grid grid-cols-2 gap-4 text-xs">
                      {currentCheck.columns.map((column) => (
                        <p key={column}>{column}</p>
                      ))}
                    </div>
                  )}
                </div>
                <p>{currentCheck.after}</p>
              </div>
            </div>
          </section>

          <div
            aria-hidden="true"
            className="flex w-14 shrink-0 items-center justify-center text-2xl text-border-strong"
          >
            →
          </div>

          <section
            aria-label="옮긴 내용"
            className="flex min-w-0 flex-1 flex-col gap-2"
          >
            <div className="flex items-center leading-normal">
              <p className="flex-1 text-[13px] font-medium">옮긴 내용</p>
              <p className="text-xs text-fg-sub">
                틀린 곳은 직접 고칠 수 있어요
              </p>
            </div>
            <div className="flex flex-1 flex-col gap-3 rounded-xl bg-subtle p-7 text-sm leading-normal">
              <p className="text-[15px] font-semibold">
                {currentCheck.heading}
              </p>
              <p>{currentCheck.before}</p>
              {renderCheckBox(
                currentCheck.id,
                currentIndex,
                KIND_LABEL[currentCheck.kind],
                '순서 확인 필요',
              )}
              <p>{currentCheck.after}</p>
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
                틀린 곳은 직접 고칠 수 있어요
              </p>
            </div>
            <div className="flex flex-1 flex-col gap-3 overflow-y-auto rounded-xl bg-subtle p-7 text-sm leading-normal">
              {props.text.split('\n').map((line, lineIndex) => {
                const checkIndex = checkIndexByLine.get(lineIndex);
                if (checkIndex !== undefined) {
                  const check = props.checks[checkIndex];
                  return (
                    <div
                      key={`check-${check.id}`}
                      ref={(element) => {
                        checkRefs.current[check.id] = element;
                      }}
                    >
                      {renderCheckBox(
                        check.id,
                        checkIndex,
                        '표였던 것 같아요',
                        '칸이 맞는지 확인',
                      )}
                    </div>
                  );
                }
                if (!line.trim()) return null;
                return (
                  <p
                    // 같은 문장이 여러 줄 있을 수 있어 줄 번호를 같이 씀
                    key={`${lineIndex}-${line}`}
                    className={cn(
                      HEADING_PATTERN.test(line) && 'text-[15px] font-semibold',
                    )}
                  >
                    {line}
                  </p>
                );
              })}
            </div>
          </section>
        )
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
          // 고치는 중에는 분석을 시작하지 않음
          disabled={isEditing}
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
        description={`확인하지 않은 항목이 ${uncheckedCount}개 있습니다. 계속 진행하시겠습니까?`}
        confirmLabel="AI 분석 시작"
        onConfirm={() => {
          setIsUncheckedOpen(false);
          onAnalyze();
        }}
        onCancel={() => setIsUncheckedOpen(false)}
      />
    </div>
  );
};

export default ExtractReview;
