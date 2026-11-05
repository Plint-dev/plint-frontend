export const MAX_CSV_ROWS = 10_000;
// 읽기 전에 막는 파일 크기. 한 행에 2KB씩 10,000행이어도 들어가는 크기
export const MAX_CSV_BYTES = 20 * 1024 * 1024;

export interface CsvTable {
  headers: string[];
  rows: string[][];
  // 여는 따옴표만 있고 닫는 따옴표가 없음 (뒤 줄이 한 칸으로 합쳐짐)
  hasUnclosedQuote: boolean;
  // 데이터 행이 maxRows를 넘어서 읽기를 멈춤 (rows는 그 전까지만 있음)
  isTooLong: boolean;
}

// 따옴표 안의 쉼표 · 줄바꿈 · "" 를 처리하는 작은 CSV 파서
// 데이터 행이 maxRows를 넘으면 나머지는 읽지 않고 멈춤
export const parseCsv = (text: string, maxRows = MAX_CSV_ROWS): CsvTable => {
  // 빈 줄은 빼고 모음 (첫 줄이 헤더)
  const records: string[][] = [];
  let record: string[] = [];
  let field = '';
  let inQuotes = false;
  const pushRecord = () => {
    record.push(field);
    if (record.some((cell) => cell.trim())) records.push(record);
    record = [];
    field = '';
  };
  const toTable = (isTooLong: boolean): CsvTable => {
    const [headers = [], ...rows] = records;
    return {
      headers: headers.map((header) => header.trim()),
      rows,
      hasUnclosedQuote: inQuotes,
      isTooLong,
    };
  };

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (inQuotes) {
      if (char === '"' && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        field += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      record.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[index + 1] === '\n') index += 1;
      pushRecord();
      if (records.length - 1 > maxRows) return toTable(true);
    } else {
      field += char;
    }
  }
  if (field !== '' || record.length > 0) pushRecord();
  return toTable(records.length - 1 > maxRows);
};

// 헤더보다 칸이 많은 행의 번호(헤더 다음이 1행). 없으면 null
export const findOverflowRow = ({ headers, rows }: CsvTable) => {
  const index = rows.findIndex((row) => row.length > headers.length);
  return index === -1 ? null : index + 1;
};

const decode = (buffer: ArrayBuffer, encoding: string) => {
  try {
    return new TextDecoder(encoding, { fatal: true }).decode(buffer);
  } catch {
    return null;
  }
};

// UTF-8로 읽다가 실제로 디코딩 오류가 나면 EUC-KR로 다시 읽음. 둘 다 실패하면 null
export const decodeCsv = (buffer: ArrayBuffer) =>
  decode(buffer, 'utf-8')?.replace(/^\uFEFF/, '') ?? decode(buffer, 'euc-kr');

// 헤더 이름으로 날짜 · 출처 열을 미리 골라 둠. 값은 열 번호(이름이 겹쳐도 구분되게)
export const guessColumn = (headers: string[], pattern: RegExp) => {
  const index = headers.findIndex((header) =>
    pattern.test(header.toLowerCase()),
  );
  return index === -1 ? '' : String(index);
};
