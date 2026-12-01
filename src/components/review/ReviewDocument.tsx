import { Fragment, useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

import NumberBadge from '@/components/ui/NumberBadge';
import { cn } from '@/lib/cn';

import type { ReviewBlock, ReviewField, ReviewSentence } from '@/mocks/review';

// 요구사항 추가 · 제안 뒤 바뀐 문장 (원문에 회색 'R-44 추가' 표시)
export interface SentenceOverride {
  text: string;
  addedLabel: string;
}

interface ReviewDocumentProps {
  blocks: ReviewBlock[];
  // 고른 분야가 아닌 문장은 흐리게 (심각도 높은 문제 문장은 그대로)
  focusField: ReviewField | null;
  severeIssueNos: Set<number>;
  activeIssueNo: number | null;
  selectedSentenceId: string | null;
  overrides: Record<string, SentenceOverride>;
  proposalCounts: Record<string, number>;
  // 이전 버전이면 문장을 골라도 버튼이 뜨지 않음
  isReadOnly: boolean;
  selectLabel: string;
  canSelectSentence: (sentence: ReviewSentence) => boolean;
  onIssueHover: (no: number | null) => void;
  onIssueSelect: (no: number) => void;
  onSentenceSelect: (sentence: ReviewSentence) => void;
  onSelectBlocked: () => void;
  // 06b~06d 새 버전 확인 중: 원문은 흐리게, 고른 문장이 있는 곳만 또렷하게
  newVersionCheck?: { activeSentenceId: string | null };
  // 기획서 제목 바로 아래에 넣을 내용 (06b 새 버전 확인)
  banner?: ReactNode;
}

interface SelectionTip {
  sentence: ReviewSentence;
  top: number;
  left: number;
}

const PARAGRAPH_CLASS = 'text-[15px] leading-[1.9] whitespace-pre-wrap';

// 04b 원문: 문제 문장 밑줄 + 번호, 최근 변경 · 제안 점선, 빠진 내용 상자, 문장 골라서 제안 (04d)
const ReviewDocument = ({
  blocks,
  focusField,
  severeIssueNos,
  activeIssueNo,
  selectedSentenceId,
  overrides,
  proposalCounts,
  isReadOnly,
  selectLabel,
  canSelectSentence,
  onIssueHover,
  onIssueSelect,
  onSentenceSelect,
  onSelectBlocked,
  newVersionCheck,
  banner,
}: ReviewDocumentProps) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const [tip, setTip] = useState<SelectionTip | null>(null);

  const sentenceById = new Map(
    blocks.flatMap((block) =>
      block.type === 'paragraph'
        ? block.sentences.map((sentence) => [sentence.id, sentence] as const)
        : [],
    ),
  );

  // 확인 중인 문장의 문단과 그 위 제목
  const focusBlockIndexes = new Set<number>();
  const activeCheckId = newVersionCheck?.activeSentenceId;
  blocks.forEach((block, index) => {
    if (
      block.type === 'paragraph' &&
      block.sentences.some((sentence) => sentence.id === activeCheckId)
    ) {
      focusBlockIndexes.add(index);
      if (blocks[index - 1]?.type === 'heading')
        focusBlockIndexes.add(index - 1);
    }
  });
  const isOutOfFocus = (blockIndex: number) =>
    Boolean(newVersionCheck) && !focusBlockIndexes.has(blockIndex);
  // 새 버전 확인을 마칠 때까지 원문은 읽기만 함
  const checkClass = (blockIndex: number) =>
    cn(
      newVersionCheck && 'pointer-events-none',
      isOutOfFocus(blockIndex) && 'opacity-40',
    );

  useEffect(() => {
    if (!tip) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setTip(null);
      window.getSelection()?.removeAllRanges();
    };
    // 원문 밖을 눌러 선택이 풀리면 버튼도 같이 지움
    const handleSelectionChange = () => {
      if (window.getSelection()?.isCollapsed) setTip(null);
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('selectionchange', handleSelectionChange);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('selectionchange', handleSelectionChange);
    };
  }, [tip]);

  // 한 문장 안에서 드래그하면 그 문장 아래에 버튼을 띄움
  const handleMouseUp = () => {
    if (isReadOnly || newVersionCheck) return;
    const selection = window.getSelection();
    const root = rootRef.current;
    if (!selection || selection.isCollapsed || !root) {
      setTip(null);
      return;
    }
    const findSentence = (node: Node | null) =>
      (node instanceof Element
        ? node
        : node?.parentElement
      )?.closest<HTMLElement>('[data-sentence-id]');
    const anchor = findSentence(selection.anchorNode);
    const focus = findSentence(selection.focusNode);
    const sentence =
      anchor && sentenceById.get(anchor.dataset.sentenceId ?? '');
    if (!sentence || anchor !== focus || !root.contains(anchor)) {
      setTip(null);
      return;
    }
    if (!canSelectSentence(sentence)) {
      setTip(null);
      onSelectBlocked();
      return;
    }
    const rect = selection.getRangeAt(0).getBoundingClientRect();
    const rootRect = root.getBoundingClientRect();
    setTip({
      sentence,
      top: rect.bottom - rootRect.top + 8,
      left: rect.left - rootRect.left + rect.width / 2,
    });
  };

  const renderSentence = (
    sentence: ReviewSentence,
    index: number,
    isContinuous = false,
  ) => {
    const override = overrides[sentence.id];
    const proposalCount = proposalCounts[sentence.id] ?? 0;
    // 걸린 이슈 번호 전부 (TC-11). 하나라도 심각하면 진한 밑줄, 목록에서 하나라도 고르면 강조
    const issueNos =
      sentence.issueNos ??
      (sentence.issueNo !== undefined ? [sentence.issueNo] : []);
    const isSevere = issueNos.some((no) => severeIssueNos.has(no));
    const isDimmed =
      !isSevere &&
      (sentence.isDimmed ??
        (focusField !== null && !sentence.fields.includes(focusField)));
    const isActive = activeIssueNo !== null && issueNos.includes(activeIssueNo);
    const issueNo = sentence.issueNo;
    const isCheckTarget = sentence.id === activeCheckId;

    return (
      <span key={sentence.id}>
        {index > 0 && !isContinuous && '  '}
        <span className={cn(isDimmed && 'opacity-40')}>
          {!override &&
            issueNos.map((no) => (
              <button
                key={no}
                type="button"
                aria-label={`문제 ${no} 보기`}
                onClick={() => onIssueSelect(no)}
                onMouseEnter={() => onIssueHover(no)}
                onMouseLeave={() => onIssueHover(null)}
                className="mr-1 cursor-pointer text-[13px] font-semibold text-primary"
              >
                <NumberBadge no={no} />
              </button>
            ))}
          <span
            data-sentence-id={sentence.id}
            onMouseEnter={() => issueNo !== undefined && onIssueHover(issueNo)}
            onMouseLeave={() => issueNo !== undefined && onIssueHover(null)}
            onClick={() => {
              // 글자를 드래그한 경우는 문제 보기로 넘어가지 않음
              if (issueNo === undefined || override) return;
              if (!window.getSelection()?.isCollapsed) return;
              onIssueSelect(issueNo);
            }}
            className={cn(
              'rounded-sm underline-offset-[5px] transition-colors',
              issueNo !== undefined &&
                !override &&
                !isCheckTarget &&
                'cursor-pointer underline',
              issueNo !== undefined &&
                !override &&
                !isCheckTarget &&
                (isSevere
                  ? 'font-medium decoration-conflict decoration-[3px]'
                  : 'decoration-issue-line decoration-2'),
              issueNo === undefined &&
                !isCheckTarget &&
                sentence.isChanged &&
                'underline decoration-change-line decoration-dotted decoration-[1.5px]',
              issueNo === undefined &&
                !isCheckTarget &&
                proposalCount > 0 &&
                'underline decoration-proposal-line decoration-dotted decoration-[1.5px]',
              isActive && 'bg-highlight',
              selectedSentenceId === sentence.id && 'bg-primary-soft',
              override && 'text-fg-muted',
              isCheckTarget &&
                'font-medium text-warning underline decoration-change-line decoration-dotted decoration-[1.5px]',
            )}
          >
            {override?.text ?? sentence.text}
          </span>
          {override && (
            <span className="text-xs text-fg-muted">
              {' '}
              {override.addedLabel} 추가
            </span>
          )}
          {!override && sentence.isChanged && (
            <span className="text-xs font-medium text-warning"> 최근 변경</span>
          )}
          {!override && proposalCount > 0 && (
            <Link
              to={`/issues?q=${sentence.requirementLabel ?? ''}`}
              className="text-xs font-medium text-primary"
            >
              {' '}
              제안 {proposalCount} ›
            </Link>
          )}
        </span>
      </span>
    );
  };

  return (
    <div
      ref={rootRef}
      onMouseUp={handleMouseUp}
      className={cn('relative flex flex-col gap-3 px-2 pt-2 pb-10')}
    >
      {blocks.map((block, blockIndex) => {
        const key = `${block.type}-${blockIndex}`;
        if (block.type === 'title') {
          return (
            <Fragment key={key}>
              <h2 className="text-xl leading-normal font-semibold">
                {block.text}
              </h2>
              {banner}
            </Fragment>
          );
        }
        if (block.type === 'heading') {
          return (
            <h3
              key={key}
              className={cn(
                'text-base leading-normal font-semibold',
                checkClass(blockIndex),
              )}
            >
              {block.text}
            </h3>
          );
        }
        if (block.type === 'missing') {
          const isDimmed =
            !severeIssueNos.has(block.issueNo) &&
            (block.isDimmed ??
              (focusField !== null && !block.fields.includes(focusField)));
          return (
            <button
              key={key}
              type="button"
              onClick={() => onIssueSelect(block.issueNo)}
              onMouseEnter={() => onIssueHover(block.issueNo)}
              onMouseLeave={() => onIssueHover(null)}
              className={cn(
                'flex w-full cursor-pointer items-center gap-2 rounded-lg border border-dashed border-missing-line bg-warning-soft px-3.5 py-2.5 text-left leading-normal',
                activeIssueNo === block.issueNo && 'bg-conflict-soft',
                isDimmed && 'opacity-40',
                checkClass(blockIndex),
              )}
            >
              <NumberBadge no={block.issueNo} />
              <span className="text-sm font-medium text-warning">
                빠진 내용: {block.text}
              </span>
            </button>
          );
        }
        return (
          <p key={key} className={cn(PARAGRAPH_CLASS, checkClass(blockIndex))}>
            {block.sentences.map((sentence, index) =>
              renderSentence(sentence, index, block.isContinuous),
            )}
          </p>
        );
      })}

      {tip && !isReadOnly && (
        <button
          type="button"
          // 버튼을 누를 때 선택이 풀리지 않도록 mousedown 기본 동작을 막음
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => {
            onSentenceSelect(tip.sentence);
            setTip(null);
          }}
          style={{ top: tip.top, left: tip.left }}
          className="absolute z-10 -translate-x-1/2 cursor-pointer rounded-lg bg-primary-fill px-3 py-2 text-[13px] leading-normal font-medium whitespace-nowrap text-on-primary-fill shadow-menu"
        >
          {selectLabel}
        </button>
      )}
    </div>
  );
};

export default ReviewDocument;
