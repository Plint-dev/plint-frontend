export const MAX_CSV_ROWS = 10_000;

export interface CsvTable {
  headers: string[];
  rows: string[][];
}

// 따옴표 안의 쉼표 · 줄바꿈 · "" 를 처리하는 작은 CSV 파서
export const parseCsv = (text: string): CsvTable => {
  const records: string[][] = [];
  let record: string[] = [];
  let field = '';
  let inQuotes = false;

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
      record.push(field);
      records.push(record);
      record = [];
      field = '';
    } else {
      field += char;
    }
  }
  if (field !== '' || record.length > 0) {
    record.push(field);
    records.push(record);
  }

  const nonEmpty = records.filter((row) => row.some((cell) => cell.trim()));
  const [headers = [], ...rows] = nonEmpty;
  return { headers: headers.map((header) => header.trim()), rows };
};

// UTF-8로 읽다가 글자가 깨지면 EUC-KR로 다시 읽음. 둘 다 깨지면 null
export const decodeCsv = (buffer: ArrayBuffer) => {
  const utf8 = new TextDecoder('utf-8').decode(buffer).replace(/^\uFEFF/, '');
  if (!utf8.includes('�')) return utf8;
  const eucKr = new TextDecoder('euc-kr').decode(buffer);
  return eucKr.includes('�') ? null : eucKr;
};

// 헤더 이름으로 날짜 · 출처 열을 미리 골라 둠
export const guessColumn = (headers: string[], pattern: RegExp) =>
  headers.find((header) => pattern.test(header.toLowerCase())) ?? '';
