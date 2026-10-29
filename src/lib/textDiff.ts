export interface DiffPart {
  type: 'same' | 'removed' | 'added';
  text: string;
}

// 글자 단위 비교 (가장 긴 공통 부분). 한 문장 길이라 O(n·m)으로 충분함
// word면 띄어쓰기 단위로 비교 (문장이 많이 바뀐 경우 덜 잘게 쪼개짐)
export const diffText = (
  before: string,
  after: string,
  unit: 'char' | 'word' = 'char',
): DiffPart[] => {
  const split = (text: string) =>
    unit === 'char' ? [...text] : text.split(/(\s+)/).filter(Boolean);
  const a = split(before);
  const b = split(after);
  const table = Array.from({ length: a.length + 1 }, () =>
    new Array<number>(b.length + 1).fill(0),
  );

  for (let i = a.length - 1; i >= 0; i -= 1) {
    for (let j = b.length - 1; j >= 0; j -= 1) {
      table[i][j] =
        a[i] === b[j]
          ? table[i + 1][j + 1] + 1
          : Math.max(table[i + 1][j], table[i][j + 1]);
    }
  }

  const parts: DiffPart[] = [];
  const push = (type: DiffPart['type'], char: string) => {
    const last = parts[parts.length - 1];
    if (last?.type === type) last.text += char;
    else parts.push({ type, text: char });
  };

  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      push('same', a[i]);
      i += 1;
      j += 1;
    } else if (table[i + 1][j] >= table[i][j + 1]) {
      push('removed', a[i]);
      i += 1;
    } else {
      push('added', b[j]);
      j += 1;
    }
  }
  while (i < a.length) push('removed', a[i++]);
  while (j < b.length) push('added', b[j++]);

  return parts;
};
