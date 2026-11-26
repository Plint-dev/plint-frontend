import { toConflictType } from '@/components/issue/issueLabels';

import type { IssueListItem } from '@/components/review/IssueList';
import type {
  EditorDoc,
  EditorParagraph,
  ReviewIssueSummary,
  ReviewResponse,
} from '@/features/document/types';
import type { ReviewBlock, ReviewSentence } from '@/mocks/review';

// 서버 원문 나누기(DocumentSegmenter)와 같은 규칙. 밑줄 위치가 이 규칙으로 만든 글 기준이라 똑같이 맞춰야 함
const HEADING_MAX_LENGTH = 40;
const MARKDOWN_HEADING = /^(#{1,6})\s+(.+)$/;
const NUMBERED_HEADING = /^(\d+(?:\.\d+)*)\.?\s+\S.*$/;
const CHAPTER_HEADING = /^제\s*\d+\s*([장절])\s*.*$/;
const ROMAN_HEADING = /^[IVXⅠ-Ⅻ]+\.\s+\S.*$/;
// 문장이 끝나는 모양이면 번호가 있어도 제목이 아니라 목록 항목
const HEADING_SENTENCE_END = /(다|함|됨)$|[.!?]$/;

const headingLevel = (line: string) => {
  const markdown = MARKDOWN_HEADING.exec(line);
  if (markdown) return markdown[1].length;
  if (line.length > HEADING_MAX_LENGTH || HEADING_SENTENCE_END.test(line)) {
    return 0;
  }
  const numbered = NUMBERED_HEADING.exec(line);
  if (numbered) return numbered[1].split('.').length;
  const chapter = CHAPTER_HEADING.exec(line);
  if (chapter) return chapter[1] === '장' ? 1 : 2;
  return ROMAN_HEADING.test(line) ? 1 : 0;
};

interface TextBlock {
  text: string;
  start: number;
  end: number;
  level: number;
  // 추출 확인 항목이 걸린 문단이면 그 번호
  checkIndex?: number;
}

const blockText = (paragraph: EditorParagraph) =>
  paragraph.content?.map((node) => node.text).join('') ?? '';

// 빈 문단은 빼고, 블록 사이 줄바꿈 1글자를 세며 위치를 매김 (마크다운 제목은 # 을 뗀 글로)
const toTextBlocks = (content: EditorDoc): TextBlock[] => {
  const blocks: TextBlock[] = [];
  let offset = 0;
  content.content.forEach((paragraph) => {
    let text = blockText(paragraph).trim();
    if (!text) return;
    const level = headingLevel(text);
    if (level > 0) text = MARKDOWN_HEADING.exec(text)?.[2].trim() ?? text;
    if (blocks.length > 0) offset += 1;
    blocks.push({
      text,
      start: offset,
      end: offset + text.length,
      level,
      checkIndex: paragraph.attrs?.extractionCheck,
    });
    offset += text.length;
  });
  return blocks;
};

interface Range {
  start: number;
  end: number;
  sentence: Omit<ReviewSentence, 'id' | 'text'>;
}

// 블록 하나를 밑줄 · 일반 글 조각으로 나눔 (겹치는 밑줄은 앞의 것만)
// 이슈 번호 목록 → 대표 번호(가장 작은) + 전체 (겹침 없이 작은 순). 없으면 둘 다 없음
const issueNosOf = (nos: number[]) => {
  const sorted = [...new Set(nos)].sort((a, b) => a - b);
  return sorted.length > 0
    ? { issueNo: sorted[0], issueNos: sorted }
    : { issueNo: undefined, issueNos: undefined };
};

const toSentences = (
  block: TextBlock,
  blockIndex: number,
  ranges: Range[],
): ReviewSentence[] => {
  const sentences: ReviewSentence[] = [];
  let cursor = block.start;
  const pushText = (start: number, end: number, extra: Range['sentence']) => {
    if (end <= start) return;
    sentences.push({
      id: `b${blockIndex}-${start}`,
      text: block.text.slice(start - block.start, end - block.start),
      start,
      ...extra,
    });
  };
  ranges
    .filter((range) => range.start < block.end && range.end > block.start)
    .forEach((range) => {
      const start = Math.max(range.start, block.start);
      const end = Math.min(range.end, block.end);
      // 앞 구간과 겹치면 버리지 않고 겹친 문장에 이슈 번호를 더함 (같은 문장에 걸린 이슈가 사라지지 않게)
      if (start < cursor) {
        const covering = sentences.findLast(
          (sentence) => (sentence.start ?? 0) <= start,
        );
        if (covering && range.sentence.issueNos?.length) {
          Object.assign(
            covering,
            issueNosOf([
              ...(covering.issueNos ?? []),
              ...range.sentence.issueNos,
            ]),
          );
        }
        return;
      }
      pushText(cursor, start, { fields: [], isDimmed: false });
      pushText(start, end, range.sentence);
      cursor = end;
    });
  pushText(cursor, block.end, { fields: [], isDimmed: false });
  return sentences;
};

// 새 버전 확인 항목의 새 문장 위치 (06b~06d 원문에서 확인할 문장 표시)
export interface CheckMark {
  start: number;
  end: number;
  label: string;
  // 고른 항목이면 바뀐 문장 점선
  isChanged: boolean;
}

// 단어가 이만큼 겹치는 문단이면 같은 문장으로 봄 (AI가 요구사항 문장을 다듬어 원문과 글자가 다를 수 있음)
const MIN_WORD_OVERLAP = 0.5;

const toWords = (text: string) =>
  text.split(/[\s.,·]+/).filter((word) => word.length > 1);

// 원문에서 문장 위치를 찾음 (서버 위치 기준과 같은 글). 그대로 없으면 단어가 가장 많이 겹치는 문단, 그것도 없으면 null
export const findTextRange = (content: EditorDoc, text: string) => {
  const target = text.trim();
  if (!target) return null;
  const blocks = toTextBlocks(content).filter((block) => block.level === 0);
  const exact = blocks.find((block) => block.text.includes(target));
  if (exact) {
    const start = exact.start + exact.text.indexOf(target);
    return { start, end: start + target.length };
  }
  const words = toWords(target);
  if (words.length === 0) return null;
  const scored = blocks
    .map((block) => ({
      block,
      score:
        words.filter((word) => block.text.includes(word)).length / words.length,
    }))
    .filter(({ score }) => score >= MIN_WORD_OVERLAP)
    .sort((a, b) => b.score - a.score);
  const best = scored[0]?.block;
  return best ? { start: best.start, end: best.end } : null;
};

// 분석에서 뺀 추출 확인 항목 번호 (DOC-04 status EXCLUDED). 원문 검토에서 흐리게 보임
export const excludedChecksOf = (detail: {
  extractionChecks: { index: number; status: string }[];
}) =>
  new Set(
    detail.extractionChecks
      .filter((check) => check.status === 'EXCLUDED')
      .map((check) => check.index),
  );

// 원문(DOC-04) + 검토 표시(DOC-10) → 원문 화면 블록. 검토가 없으면(분석 전) 밑줄 없이
// 새 버전 확인 중이면 검토 대신 확인할 문장(checkMarks)에 번호를 붙임
export const toReviewBlocks = (
  title: string,
  content: EditorDoc,
  review: ReviewResponse | undefined,
  checkMarks: CheckMark[] = [],
  // 분석에서 뺀 추출 확인 항목 번호 (그 문단은 흐리게)
  excludedChecks: ReadonlySet<number> = new Set(),
): ReviewBlock[] => {
  const noByIssueId = new Map(
    review?.issues.map((issue) => [issue.issueId, issue.no]) ?? [],
  );
  const ranges: Range[] = [
    ...(review?.marks ?? []).map((mark) => ({
      start: mark.start,
      end: mark.end,
      sentence: {
        requirementLabel: mark.label,
        ...issueNosOf(mark.issueNos),
        isChanged: mark.recentlyChanged,
        isDimmed: mark.dimmed,
        fields: [],
      },
    })),
    ...(review?.quoteMarks ?? []).map((quote) => ({
      start: quote.start,
      end: quote.end,
      sentence: {
        ...issueNosOf(
          [noByIssueId.get(quote.issueId)].filter(
            (no): no is number => no !== undefined,
          ),
        ),
        isDimmed: false,
        fields: [],
      },
    })),
    ...checkMarks.map((mark) => ({
      start: mark.start,
      end: mark.end,
      sentence: {
        requirementLabel: mark.label,
        isChanged: mark.isChanged,
        isDimmed: false,
        fields: [],
      },
    })),
  ].sort((a, b) => a.start - b.start);

  const textBlocks = toTextBlocks(content);
  const blocks: ReviewBlock[] = [{ type: 'title', text: title }];
  textBlocks.forEach((block, index) => {
    blocks.push(
      block.level > 0
        ? { type: 'heading', text: block.text }
        : {
            type: 'paragraph',
            isContinuous: true,
            sentences:
              block.checkIndex !== undefined &&
              excludedChecks.has(block.checkIndex)
                ? toSentences(block, index, ranges).map((sentence) => ({
                    ...sentence,
                    isDimmed: true,
                  }))
                : toSentences(block, index, ranges),
          },
    );
  });

  // 빠진 내용은 그 섹션 끝(다음 같은 단계 이상 제목 앞)에, 섹션을 모르면 맨 끝에
  (review?.missingNotes ?? []).forEach((note) => {
    const issueNo = noByIssueId.get(note.issueId);
    if (issueNo === undefined) return;
    const missing: ReviewBlock = {
      type: 'missing',
      issueNo,
      text: note.text.replace(/^빠진 내용:\s*/, ''),
      fields: [],
      isDimmed: false,
    };
    const headingIndex = textBlocks.findIndex(
      (block) => block.level > 0 && block.text === note.section,
    );
    if (headingIndex === -1) {
      blocks.push(missing);
      return;
    }
    const level = textBlocks[headingIndex].level;
    const nextIndex = textBlocks.findIndex(
      (block, index) =>
        index > headingIndex && block.level > 0 && block.level <= level,
    );
    // blocks는 맨 앞 제목 1개 + textBlocks 순서. 앞서 넣은 빠진 내용 상자만큼 밀림
    const anchor = nextIndex === -1 ? undefined : textBlocks[nextIndex];
    const insertAt = anchor
      ? blocks.findIndex(
          (item) => item.type === 'heading' && item.text === anchor.text,
        )
      : blocks.length;
    blocks.splice(insertAt === -1 ? blocks.length : insertAt, 0, missing);
  });
  return blocks;
};

// 패널 목록. 서버가 상태 탭으로 걸러 주므로 해결 여부는 탭으로 판단 (전체 탭은 표시 안 함)
export const toIssueListItems = (
  issues: ReviewIssueSummary[],
  isResolvedTab: boolean,
): IssueListItem[] =>
  issues.map((issue) => ({
    no: issue.no,
    issueId: issue.issueId,
    type: toConflictType(issue.detectType) ?? 'AMBIGUOUS',
    title: issue.title,
    summary: issue.reason,
    section: issue.location ?? '',
    isSevere: issue.severity === 'HIGH',
    isResolved: isResolvedTab,
    fields: issue.fields ?? [],
  }));
