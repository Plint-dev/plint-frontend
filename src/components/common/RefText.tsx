import { Fragment, useContext } from 'react';

import RefCode from '@/components/common/RefCode';
import {
  REF_PATTERN,
  RefKnownContext,
} from '@/components/common/useRefPreview';

import type { RefPreview } from '@/components/common/useRefPreview';

interface RefTextProps {
  text: string;
  // 화면에 이미 있는 번호 내용 (label → 내용). 없는 번호는 올렸을 때 찾아 옴
  known?: Record<string, RefPreview>;
}

// 글 안의 R-07 · I-02 · T-15를 찾아 올리면 내용이 뜨는 번호로 바꿈
const RefText = ({ text, known }: RefTextProps) => {
  const contextKnown = useContext(RefKnownContext);
  const parts: (string | { label: string })[] = [];
  let last = 0;
  for (const match of text.matchAll(REF_PATTERN)) {
    const index = match.index ?? 0;
    if (index > last) parts.push(text.slice(last, index));
    parts.push({ label: match[0] });
    last = index + match[0].length;
  }
  if (parts.length === 0) return text;
  if (last < text.length) parts.push(text.slice(last));

  return parts.map((part, index) =>
    typeof part === 'string' ? (
      <Fragment key={index}>{part}</Fragment>
    ) : (
      <RefCode
        key={index}
        label={part.label}
        preview={known?.[part.label] ?? contextKnown[part.label]}
        className="font-sans"
      />
    ),
  );
};

export default RefText;
