import type {
  ExtractCheck,
  ExtractResult,
} from '@/components/document/ExtractReview';
import type {
  EditorDoc,
  EditorParagraph,
  VersionDetail,
  VersionEditRequest,
} from '@/features/document/types';

const paragraphText = (paragraph: EditorParagraph | undefined) =>
  paragraph?.content?.map((node) => node.text).join('') ?? '';

// 확인 항목이 걸린 문단 범위. 표는 행마다 문단이라 이어진 여러 문단에 같은 번호가 붙음
const findCheckRange = (paragraphs: EditorParagraph[], index: number) => {
  const start = paragraphs.findIndex(
    (paragraph) => paragraph.attrs?.extractionCheck === index,
  );
  if (start === -1) return null;
  let end = start;
  while (paragraphs[end + 1]?.attrs?.extractionCheck === index) end += 1;
  return { start, end };
};

// 확인 항목마다 걸린 문단(줄마다 한 문단)과 앞뒤 문단. 문단이 지워진 항목은 뺌
export const toExtractChecks = ({
  content,
  extractionChecks,
}: VersionDetail): ExtractCheck[] =>
  extractionChecks.flatMap((check) => {
    const range = findCheckRange(content.content, check.index);
    if (!range) return [];
    return [
      {
        id: check.index,
        kind: check.kind,
        page: check.originalPage,
        before: paragraphText(content.content[range.start - 1]),
        after: paragraphText(content.content[range.end + 1]),
        extractedText: content.content
          .slice(range.start, range.end + 1)
          .map(paragraphText)
          .join('\n'),
      },
    ];
  });

// 고친 글을 줄마다 문단으로. 확인 항목 번호는 그대로 둠 (편집기가 위치를 지킴)
const toCheckParagraphs = (index: number, text: string): EditorParagraph[] =>
  text
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => ({
      type: 'paragraph',
      attrs: { extractionCheck: index },
      content: [{ type: 'text', text: line }],
    }));

// 확인 결과 → DOC-05 요청. 고친 항목은 원문 문단을 바꾸고 EDIT, 확인만 한 항목은 CONFIRM
// 바꿀 게 없으면 null
export const toVersionEdit = (
  content: EditorDoc,
  { confirmedIds, editedTexts }: ExtractResult,
): VersionEditRequest | null => {
  const editedIds = Object.keys(editedTexts).map(Number);
  const checks = [
    ...editedIds.map((index) => ({ index, action: 'EDIT' as const })),
    ...confirmedIds
      .filter((index) => !editedIds.includes(index))
      .map((index) => ({ index, action: 'CONFIRM' as const })),
  ];
  if (checks.length === 0) return null;
  if (editedIds.length === 0) return { checks };

  const paragraphs = editedIds.reduce((result, index) => {
    const range = findCheckRange(result, index);
    if (!range) return result;
    return [
      ...result.slice(0, range.start),
      ...toCheckParagraphs(index, editedTexts[index]),
      ...result.slice(range.end + 1),
    ];
  }, content.content);

  return { checks, content: { ...content, content: paragraphs } };
};
