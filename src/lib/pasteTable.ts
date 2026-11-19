// 노션 · 구글 문서 · 워드에서 표를 복사해 붙일 때 (clipboard text/html에 <table>이 있으면)
// 표는 행마다 한 줄: 2칸 = '키: 값', 3칸 이상 = 'a | b | c', 1칸 = 그대로
// 2칸 표의 첫 행이 '항목 | 내용' 같은 머리글이면 뺌. 표 밖 글은 문단마다 한 줄로 그대로 둠

const BLOCK_TAGS = new Set([
  'P',
  'DIV',
  'LI',
  'UL',
  'OL',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6',
  'BLOCKQUOTE',
  'PRE',
  'SECTION',
  'ARTICLE',
]);

const HEADER_KEYS = /^(항목|구분|키|이름|분류|key|name|item)$/i;
const HEADER_VALUES = /^(내용|값|설명|비고|value|description)$/i;

const cellText = (cell: Element) =>
  (cell.textContent ?? '').replace(/\s+/g, ' ').trim();

const tableLines = (table: HTMLTableElement) => {
  const rows = [...table.rows]
    .map((row) => [...row.cells].map(cellText))
    .filter((cells) => cells.some(Boolean));
  const first = rows[0];
  if (
    first &&
    first.length === 2 &&
    HEADER_KEYS.test(first[0]) &&
    HEADER_VALUES.test(first[1])
  ) {
    rows.shift();
  }
  return rows.map((cells) => {
    if (cells.length === 1) return cells[0];
    if (cells.length === 2) return `${cells[0]}: ${cells[1]}`;
    return cells.join(' | ');
  });
};

// 표가 없으면 null (기본 붙여넣기)
export const tableHtmlToText = (html: string): string | null => {
  if (!/<table[\s>]/i.test(html)) return null;
  const doc = new DOMParser().parseFromString(html, 'text/html');
  if (!doc.querySelector('table')) return null;

  const out: string[] = [];
  let line = '';
  const flush = () => {
    if (line.trim()) out.push(line.replace(/\s+/g, ' ').trim());
    line = '';
  };
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      line += node.textContent ?? '';
      return;
    }
    if (!(node instanceof Element)) return;
    if (node.tagName === 'STYLE' || node.tagName === 'SCRIPT') return;
    if (node instanceof HTMLTableElement) {
      flush();
      out.push(...tableLines(node));
      return;
    }
    if (node.tagName === 'BR') {
      flush();
      return;
    }
    const isBlock = BLOCK_TAGS.has(node.tagName);
    if (isBlock) flush();
    node.childNodes.forEach(walk);
    if (isBlock) flush();
  };
  doc.body.childNodes.forEach(walk);
  flush();
  return out.join('\n');
};
